"""Test archive/source/architecture isolation; fake Mach-O headers are not SDK runtime proof."""
import importlib.util,io,json,os,platform,struct,sys,tarfile,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
spec=importlib.util.spec_from_file_location('app_provenance',Path(__file__).with_name('app-provenance.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

def create(directory,extras=(),cpu=None):
    path=directory/'app.tar.gz'
    if cpu is None:cpu=0x100000c if platform.machine()=='arm64' else 0x1000007
    with tarfile.open(path,'w:gz') as archive:
        root=tarfile.TarInfo('BridgeeSdkCompile.app');root.type=tarfile.DIRTYPE;archive.addfile(root)
        data=b'\xcf\xfa\xed\xfe'+struct.pack('<I',cpu);binary=tarfile.TarInfo('BridgeeSdkCompile.app/BridgeeSdkCompile');binary.size=len(data);archive.addfile(binary,io.BytesIO(data))
        for info,data in extras:archive.addfile(info,io.BytesIO(data) if data is not None else None)
    return path

class Provenance(unittest.TestCase):
    def test_exact_context_archive_and_binary_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory=Path(tmp);create(directory)
            with patch.dict(os.environ,{'GITHUB_SHA':'4'*40,'RCT_NEW_ARCH_ENABLED':'0'}):
                for mode in ['write','verify']:
                    with patch.object(sys,'argv',['app-provenance.py',mode,'--directory',tmp]):m.main()
                receipt=json.loads((directory/'provenance.json').read_text());self.assertEqual(receipt['binaryArchitecture'],platform.machine())
                with patch.dict(os.environ,{'GITHUB_SHA':'5'*40}),patch.object(sys,'argv',['app-provenance.py','verify','--directory',tmp]):
                    with self.assertRaisesRegex(ValueError,'provenance_mismatch'):m.main()
    def test_wrong_binary_architecture_cannot_receive_provenance(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory=Path(tmp);create(directory,cpu=0x1000007 if platform.machine()=='arm64' else 0x100000c)
            with patch.dict(os.environ,{'GITHUB_SHA':'4'*40,'RCT_NEW_ARCH_ENABLED':'0'}),patch.object(sys,'argv',['app-provenance.py','write','--directory',tmp]):
                with self.assertRaisesRegex(ValueError,'binary_host_mismatch'):m.main()
            self.assertFalse((directory/'provenance.json').exists())
    def test_traversal_absolute_links_hardlinks_duplicates_and_devices_are_rejected(self):
        entries=[]
        info=tarfile.TarInfo('../outside');entries.append((info,b''))
        info=tarfile.TarInfo('BridgeeSdkCompile.app/link');info.type=tarfile.SYMTYPE;info.linkname='/outside';entries.append((info,None))
        info=tarfile.TarInfo('BridgeeSdkCompile.app/link');info.type=tarfile.SYMTYPE;info.linkname='../../outside';entries.append((info,None))
        info=tarfile.TarInfo('BridgeeSdkCompile.app/link');info.type=tarfile.LNKTYPE;info.linkname='other';entries.append((info,None))
        info=tarfile.TarInfo('BridgeeSdkCompile.app/BridgeeSdkCompile');entries.append((info,b''))
        info=tarfile.TarInfo('BridgeeSdkCompile.app/device');info.type=tarfile.CHRTYPE;entries.append((info,None))
        for entry in entries:
            with tempfile.TemporaryDirectory() as tmp:
                path=create(Path(tmp),[entry])
                with self.assertRaises(ValueError):m.validate_archive(path)
    def test_framework_child_link_is_bounded_and_archive_tampering_is_detected(self):
        info=tarfile.TarInfo('BridgeeSdkCompile.app/Frameworks/F.framework/Current');info.type=tarfile.SYMTYPE;info.linkname='Versions/A'
        with tempfile.TemporaryDirectory() as tmp:
            directory=Path(tmp);create(directory,[(info,None)]);self.assertEqual(m.validate_archive(directory/'app.tar.gz'),platform.machine())
            with patch.dict(os.environ,{'GITHUB_SHA':'4'*40,'RCT_NEW_ARCH_ENABLED':'1'}),patch.object(sys,'argv',['app-provenance.py','write','--directory',tmp]):m.main()
            create(directory)
            with patch.dict(os.environ,{'GITHUB_SHA':'4'*40,'RCT_NEW_ARCH_ENABLED':'1'}),patch.object(sys,'argv',['app-provenance.py','verify','--directory',tmp]):
                with self.assertRaisesRegex(ValueError,'provenance_mismatch'):m.main()
if __name__=='__main__':unittest.main()
