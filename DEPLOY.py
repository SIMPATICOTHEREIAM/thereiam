#!/usr/bin/env python3
"""
THEREIAM — Deploy Everything to Netlify
Run this from your THEREIAM (Startup) folder to push all images and pages live.
"""
import os, sys, hashlib, json, urllib.request, urllib.error, time, mimetypes

SITE  = "b1467ceb-cb1a-470c-8b3e-82eed63a4d7c"
TOKEN = "nfp_Tr4kDv8kaPNcmFzwUDNM4C6MoBpeoUTbf6fe"
API   = "https://api.netlify.com/api/v1"
LIVE  = "https://friendly-sunburst-a4c75d.netlify.app"
SKIP  = {"DEPLOY.py", "DEPLOY.command", "deploy-now.html", "push-images.html",
         "SESSION-NOTES.md", ".DS_Store", ".gitignore"}

HERE = os.path.dirname(os.path.abspath(__file__))

def ok(msg):   print("  ✓ " + msg)
def inf(msg):  print("  → " + msg)
def err(msg):  print("  ✗ " + msg)

def sha1(data):
    return hashlib.sha1(data).hexdigest()

def guess_mime(path):
    m, _ = mimetypes.guess_type(path)
    return m or "application/octet-stream"

def netlify(method, endpoint, body=None, raw_body=None, content_type="application/json"):
    url = API + endpoint
    headers = {"Authorization": f"Bearer {TOKEN}"}
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    elif raw_body is not None:
        data = raw_body
        headers["Content-Type"] = content_type
    else:
        data = None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())

print("")
print("=" * 50)
print("  THEREIAM — Full Site Deploy")
print("=" * 50)
print(f"  Folder: {HERE}")
print("")

# Collect files
inf("Scanning files...")
all_files = []
VALID_EXT = {".html",".js",".css",".ttf",".otf",".woff",".woff2",
             ".png",".jpg",".jpeg",".gif",".svg",".webp",".ico",".json"}

for fname in os.listdir(HERE):
    if fname in SKIP or fname.startswith("."): continue
    full = os.path.join(HERE, fname)
    if not os.path.isfile(full): continue
    ext = os.path.splitext(fname)[1].lower()
    if ext in VALID_EXT:
        all_files.append(("/" + fname, full))

for folder in ("logos", "img"):
    d = os.path.join(HERE, folder)
    if not os.path.isdir(d): continue
    for fname in os.listdir(d):
        if fname.startswith("."): continue
        full = os.path.join(d, fname)
        ext = os.path.splitext(fname)[1].lower()
        if ext in VALID_EXT:
            all_files.append(("/"+folder+"/"+fname, full))

# Build manifest
inf(f"Hashing {len(all_files)} files...")
manifest = {}
file_data = {}  # sha1 -> (path, bytes)

for i, (path, full) in enumerate(all_files):
    with open(full, "rb") as f:
        data = f.read()
    h = sha1(data)
    manifest[path] = h
    file_data[h] = (path, data)
    print(f"    [{i+1}/{len(all_files)}] {path} ({len(data)//1024}KB)", end="\r")

print(f"    {len(all_files)} files hashed.          ")

# Create deploy
inf("Creating Netlify deploy...")
try:
    deploy = netlify("POST", f"/sites/{SITE}/deploys", {"files": manifest, "async": False})
except urllib.error.HTTPError as e:
    err(f"Deploy creation failed: {e.code} {e.read().decode()[:200]}")
    input("\nPress Enter to close.")
    sys.exit(1)

deploy_id = deploy.get("id")
required  = set(deploy.get("required", []))

if not deploy_id:
    err("No deploy ID returned: " + str(deploy)[:200])
    input("\nPress Enter to close.")
    sys.exit(1)

ok(f"Deploy ID: {deploy_id}")
ok(f"Files Netlify needs: {len(required)}")

# Upload required files
if required:
    done = 0
    for h in required:
        if h not in file_data:
            err(f"  Unknown hash {h[:10]}... — skipping")
            continue
        path, data = file_data[h]
        mime = guess_mime(path)
        done += 1
        inf(f"Uploading ({done}/{len(required)}): {path} ({len(data)//1024}KB)")
        try:
            netlify("PUT", f"/deploys/{deploy_id}/files{path}",
                    raw_body=data, content_type=mime)
        except Exception as e:
            err(f"  Upload error: {e}")
        time.sleep(0.05)
else:
    ok("All files already cached by Netlify — no uploads needed")

# Wait for live
inf("Waiting for deploy to go live...")
deadline = time.time() + 120
while time.time() < deadline:
    time.sleep(3)
    try:
        status = netlify("GET", f"/deploys/{deploy_id}")
        state  = status.get("state", "?")
        print(f"    State: {state}", end="\r")
        if state == "ready":
            url = status.get("ssl_url") or status.get("url", "")
            print("")
            print("")
            print("=" * 50)
            ok("DEPLOY COMPLETE — site is live!")
            ok(f"URL: {url}")
            print("=" * 50)
            break
        if state == "error":
            err("Deploy errored!")
            break
    except Exception as e:
        err(f"Status check error: {e}")
        break
else:
    err("Timed out waiting for deploy")

print("")
input("Press Enter to close this window.")
