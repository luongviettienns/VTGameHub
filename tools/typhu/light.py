"""Bake skylight and soft shadows onto the meshes from sculpt.cjs, no runtime ray tracing."""
from pathlib import Path
import gzip, base64, json
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

temp = Path('build/typhu')
groups = json.loads((temp/'meshes.json').read_text())
rng = np.random.default_rng(29)

def light(p,n,triangles):
    env = EmbreeScene()
    geometry = TriangleMesh(env,p,triangles.astype('int32'))
    origins = np.ascontiguousarray(p + n * .004, dtype='float32')
    def distances(direction):
        return env.run(origins,np.float32([direction]),query='DISTANCE')
    ao = np.zeros(len(n))
    sun = np.zeros(len(n))
    for j in range(52):
        h = (j+.5)/26-1
        a = j*2.399963
        v = np.float32([np.cos(a)*np.sqrt(1-h*h),h,np.sin(a)*np.sqrt(1-h*h)])
        ao += np.maximum(n@v,0)*np.maximum(0,1-distances(v)/.595)/13
    for j in range(16):
        v = np.float32([-.58,1,.45]) + rng.normal(0,.078,3)
        v /= np.linalg.norm(v)
        sun += np.maximum(n@v,0)*(distances(v)>10)/16
    hemi = n[:,1]*.5+.5
    fill = np.array([.59,.655,.765])+hemi[:,None]*[.176,.166,.108]
    diffuse = (1-np.clip(ao,0,1)[:,None]*[.41,.45,.43])*fill + sun[:,None]*[.419,.335,.201]
    return diffuse

# Quantized XYZ (millimetres) and sRGB. Delta-code indexes to shrink the download.
out=bytearray()
with (temp/'meshes.bin').open('rb') as f:
    for info in groups:
        name,count,nb=info
        p,n=[np.fromfile(f,'<f4',count*3).reshape(-1,3) for _ in range(2)]
        rgb=np.fromfile(f,'u1',count*3).reshape(-1,3)
        faces=np.fromfile(f,'<u4',nb).reshape(-1,3)
        rgb=np.clip(rgb*light(p,n,faces),0,255).round().astype('uint8')
        xyz=(p*1000).round().astype('<i2')
        vertices,idx=np.unique(np.column_stack((xyz,rgb)),axis=0,return_inverse=True)
        remap,first=np.unique(idx.ravel(),return_index=True)
        order=np.argsort(first)
        vertices=vertices[order]
        i=np.argsort(order)[idx.ravel()[faces.ravel()]]
        info[1]=len(vertices)
        # Use local indexes to improve compression and avoid vertex duplication.
        out.extend(vertices[:,:3].T.astype('<i2').tobytes())
        out.extend(vertices[:,3:].T.astype('uint8').tobytes())
        delta=np.diff(i,prepend=0)
        out.extend(delta.astype('<i4').tobytes())
        print(name,len(vertices),nb//3)
data=base64.b64encode(gzip.compress(bytes(out),compresslevel=7,mtime=0)).decode('ascii')
Path('games/typhu/city.js').write_text('const townMeshes='+json.dumps(groups)+'\nconst townBytes="'+data+'"\n')
print('packed bytes', len(data))
