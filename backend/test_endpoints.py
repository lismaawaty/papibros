import urllib.request, json
BASE="http://127.0.0.1:8000"
def req(path, data=None, token=None):
    body=None; headers={"Content-Type":"application/json"}
    if data: body=json.dumps(data).encode()
    if token: headers["Authorization"]="Bearer "+token
    r=urllib.request.Request(BASE+path, data=body, headers=headers, method="POST" if data else "GET")
    try:
        with urllib.request.urlopen(r) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())

print("HEALTH", req("/health"))
print("REGISTER", req("/auth/register", {"username":"papirules","password":"rahasia123","email":"papi@test.com"}))
print("REGISTER dup", req("/auth/register", {"username":"papirules","password":"rahasia123"}))
print("LOGIN", req("/auth/login", {"username":"papirules","password":"rahasia123"}))
print("LOGIN wrong", req("/auth/login", {"username":"papirules","password":"salah"}))
tok=req("/auth/login", {"username":"papirules","password":"rahasia123"})[1]["access_token"]
print("LEVELS", req("/levels", token=tok))
print("CREATE RUN", req("/runs", {"level_code":"hutan-01"}, token=tok))
run=req("/runs", {"level_code":"hutan-01"}, token=tok)[1]
rid=run["run_id"]
print("FINISH RUN", req(f"/runs/{rid}/finish", {"time_ms":120000,"coins":45,"score":950}, token=tok))
print("LEADERBOARD", req("/leaderboard/hutan-01", token=tok))
print("LEVELS noauth", req("/levels")[0])
print("RUN noauth", req("/runs", {"level_code":"hutan-01"})[0])
