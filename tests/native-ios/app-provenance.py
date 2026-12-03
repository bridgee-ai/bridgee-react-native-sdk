#!/usr/bin/env python3
"""Bind the compiled app archive to this workflow commit and matching host architecture."""
import argparse,hashlib,json,os,platform,re,struct,tarfile
from pathlib import Path,PurePosixPath

def validate_archive(path):
    if not path.is_file() or path.is_symlink() or path.stat().st_size > 536870912:
        raise ValueError('fixture_archive_invalid')
    total=0;count=0;names=set();binary_architecture=None
    with tarfile.open(path,'r:gz') as archive:
        for member in archive:
            count+=1;total+=member.size
            name=PurePosixPath(member.name)
            if count>30000 or total>1073741824 or not name.parts or name.parts[0]!='BridgeeSdkCompile.app' or name.is_absolute() or '..' in name.parts or str(name) in names:
                raise ValueError('fixture_archive_scope_invalid')
            names.add(str(name))
            if len(name.parts)==1 and not member.isdir():raise ValueError('fixture_archive_root_invalid')
            if member.islnk():raise ValueError('fixture_archive_hardlink_invalid')
            if member.issym():
                # iOS framework links use child paths; reject upward/absolute links.
                target=PurePosixPath(member.linkname)
                if target.is_absolute() or '..' in target.parts:raise ValueError('fixture_archive_link_invalid')
            elif not (member.isfile() or member.isdir()):raise ValueError('fixture_archive_type_invalid')
            if str(name)=='BridgeeSdkCompile.app/BridgeeSdkCompile':
                if not member.isfile():raise ValueError('fixture_binary_invalid')
                header=archive.extractfile(member).read(8)
                if len(header)!=8 or header[:4]!=b"\xcf\xfa\xed\xfe":raise ValueError('fixture_binary_format_invalid')
                binary_architecture={0x100000c:'arm64',0x1000007:'x86_64'}.get(struct.unpack('<I',header[4:8])[0])
                if binary_architecture is None:raise ValueError('fixture_binary_architecture_invalid')
    if not count or binary_architecture is None:raise ValueError('fixture_archive_binary_missing')
    return binary_architecture

def digest(path):
    result=hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda:stream.read(1048576),b''):result.update(block)
    return result.hexdigest()

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('mode',choices=['write','verify']);parser.add_argument('--directory',type=Path,required=True);args=parser.parse_args()
    sha=os.environ.get('GITHUB_SHA','');architecture=platform.machine();new=os.environ.get('RCT_NEW_ARCH_ENABLED')
    if not re.fullmatch('[0-9a-f]{40}',sha) or new not in ['0','1'] or architecture not in ['arm64','x86_64']:raise ValueError('fixture_workflow_context_invalid')
    archive=args.directory/'app.tar.gz';binary=validate_archive(archive)
    if binary!=architecture:raise ValueError('fixture_binary_host_mismatch')
    expected={'sourceSha':sha,'architecture':architecture,'newArchitecture':new=='1','binaryArchitecture':binary,'archiveSha256':digest(archive)}
    receipt=args.directory/'provenance.json'
    if args.mode=='write':receipt.write_text(json.dumps(expected,indent=2)+'\n')
    elif not receipt.is_file() or receipt.is_symlink() or receipt.stat().st_size>4096 or json.loads(receipt.read_text())!=expected:raise ValueError('fixture_provenance_mismatch')
    print('fixture provenance '+args.mode+': exact workflow source, archive and host architecture verified')
if __name__=='__main__':main()
