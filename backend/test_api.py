import urllib.request
import json

data = json.dumps({"email": "test2@test.com", "password": "pass", "role": "user"}).encode("utf-8")
req = urllib.request.Request("http://127.0.0.1:8000/users/", data=data, headers={"Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req) as res:
        print(res.getcode())
        print(res.read().decode())
except urllib.error.HTTPError as e:
    print(e.code)
    print(e.read().decode())
except Exception as e:
    print(e)
