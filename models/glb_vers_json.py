"""Convertit un .glb en glTF texte (JSON, données intégrées en base64). Usage : python3 glb_vers_json.py entree.glb sortie.gltf.json"""
import base64, json, struct, sys
b = open(sys.argv[1], 'rb').read()
n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
bin_len = struct.unpack('<I', b[20 + n:24 + n])[0]; data = b[28 + n:28 + n + bin_len]
j['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(data).decode()
json.dump(j, open(sys.argv[2], 'w'), separators=(',', ':'))
