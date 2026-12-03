#!/usr/bin/env python3
"""Run the bundled SDK on an owned disposable Simulator; never use an existing device."""
import argparse
import json
import platform
from pathlib import Path
import subprocess
import time
import uuid

EXPECTED = ['architecture', 'module_discovery', 'native_configuration_receipt', 'sdk_configure',
            'sdk_native_dry_run', 'native_consent_denied', 'native_google_preserved',
            'ios_no_install_referrer', 'no_fabricated_analytics', 'dry_run_no_io',
            'unmatched_no_analytics', 'positive_campaign_bridge', 'repeat_campaign_deduplicated',
            'reconfigure_claim_preserved', 'native_http_identity_contract']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--app', type=Path, required=True)
    parser.add_argument('--new-architecture', choices=('0', '1'), required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    report = {'status': 'failed', 'expectedNewArchitecture': args.new_architecture == '1',
              'realTenant': False, 'productionModified': False, 'mode': 'synthetic-http-campaign',
              'engine': 'Hermes', 'checks': []}
    device = None
    bundle = 'ai.bridgee.internal.compile'
    stage = 'inventory'

    def simctl(*parts, timeout=60):
        return subprocess.run(['xcrun', 'simctl', *parts], capture_output=True, text=True,
                              check=True, timeout=timeout).stdout.strip()

    try:
        inventory = json.loads(simctl('list', '-j'))
        runtimes = [r for r in inventory['runtimes'] if r.get('isAvailable') and '.iOS-' in r['identifier']]
        types = [d for d in inventory['devicetypes'] if d.get('productFamily') == 'iPhone']
        if not runtimes or not types or not args.app.is_dir():
            raise RuntimeError('runtime_fixture_prerequisite_missing')
        runtime = sorted(runtimes, key=lambda r: tuple(int(n) for n in r['version'].split('.')))[-1]
        version = ([int(n) for n in runtime['version'].split('.')] + [0, 0])[:3]
        encoded = (version[0] << 16) | (version[1] << 8) | version[2]
        types = [d for d in types if d.get('minRuntimeVersion', 0) <= encoded <= d.get('maxRuntimeVersion', 0xFFFFFFFF)]
        if not types:
            raise RuntimeError('compatible_simulator_type_missing')
        report['runtime'] = runtime['identifier']
        report['simulatorType'] = types[-1]['identifier']
        report['runnerArchitecture'] = platform.machine()
        # Runtime and device type are discovered on the runner; no hardcoded OS version.
        name = 'BridgeeRuntime-' + uuid.uuid4().hex
        types.sort(key=lambda d: (d.get('minRuntimeVersion', 0), d['name']))
        report['simulatorType'] = types[-1]['identifier']
        stage = 'create_owned_simulator'
        device = simctl('create', name, types[-1]['identifier'], runtime['identifier'])
        if len(device) != 36 or any(c not in '0123456789abcdefABCDEF-' for c in device):
            raise RuntimeError('invalid_owned_simulator_receipt')
        stage = 'boot_owned_simulator'
        print(stage, flush=True)
        simctl('boot', device)
        stage = 'wait_for_first_boot'
        print(stage, flush=True)
        boot = simctl('bootstatus', device, '-b', timeout=360)
        (args.output / 'bootstatus.log').write_text(boot)
        stage = 'install_fixture_app'
        print(stage, flush=True)
        simctl('install', device, str(args.app.resolve()), timeout=240)
        stage = 'find_fixture_container'
        container = Path(simctl('get_app_container', device, bundle, 'data'))
        result_file = container / 'Documents/bridgee-runtime-result.json'
        if result_file.exists():
            raise RuntimeError('stale_runtime_result')
        stage = 'launch_fixture_app'
        print(stage, flush=True)
        simctl('launch', device, bundle)
        stage = 'wait_for_rpc_results'
        print(stage, flush=True)
        deadline = time.monotonic() + 150
        while not result_file.exists():
            if time.monotonic() >= deadline:
                raise RuntimeError('runtime_result_timeout')
            time.sleep(0.5)
        if result_file.stat().st_size > 8192:
            raise RuntimeError('runtime_result_too_large')
        observed = json.loads(result_file.read_text())
        report['observed'] = observed
        if observed.get('status') != 'passed' or observed.get('checks') != EXPECTED:
            raise RuntimeError('runtime_contract_failed')
        architecture = observed.get('architecture', {})
        expected = args.new_architecture == '1'
        if architecture.get('bridgeless') is not expected or architecture.get('fabric') is not expected or architecture.get('hermes') is not True:
            raise RuntimeError('runtime_architecture_mismatch')
        report['checks'] = EXPECTED
        identity = container / 'Library/Application Support/ai.bridgee.installation'
        report['dryRunIdentityStoreUntouched'] = observed.get('observations', {}).get('dryRunIdentityStoreUntouched') is True
        report['campaignIdentityStoreCreated'] = identity.is_dir() and any(identity.iterdir())
        if not report['dryRunIdentityStoreUntouched'] or not report['campaignIdentityStoreCreated']:
            raise RuntimeError('identity_lifecycle_contract_failed')
        report['status'] = 'passed'
    except Exception as error:
        report['errorType'] = type(error).__name__
        report['failedStage'] = stage
        if isinstance(error, RuntimeError):
            report['errorCode'] = str(error)
        if isinstance(error, subprocess.TimeoutExpired):
            report['timeoutSeconds'] = error.timeout
            progress = error.stdout or b''
            if isinstance(progress, bytes):
                progress = progress.decode('utf-8', errors='replace')
            (args.output / 'timed-out-command.log').write_text(progress[-30000:])
        if isinstance(error, subprocess.CalledProcessError):
            (args.output / 'simctl-error.log').write_text((error.stderr or '')[-30000:])
        # Logs are fixture-only, no customer config or network. Keep diagnostics bounded.
        if device:
            try:
                logs = simctl('spawn', device, 'log', 'show', '--last', '4m', '--style', 'compact',
                              '--predicate', 'process == "BridgeeSdkCompile"', timeout=30)
                (args.output / 'simulator.log').write_text(logs[-120000:])
            except Exception:
                pass
    finally:
        if device:
            try:
                simctl('shutdown', device)
            except Exception:
                pass
            try:
                simctl('delete', device)
                report['ownedSimulatorDeleted'] = True
            except Exception:
                report['ownedSimulatorDeleted'] = False
                report['status'] = 'failed'
        (args.output / 'runtime.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report))
    return 0 if report['status'] == 'passed' else 1


if __name__ == '__main__':
    raise SystemExit(main())
