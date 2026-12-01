"""Digital Maker AI (MCP over HTTP): list tools, account, video options. Writes samples/dm_*.json."""
import json, os, pathlib, urllib.request, urllib.error
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
KEY = os.environ["DIGITAL_MAKER_API_KEY"].strip()
n = 0
def rpc(method, params=None):
    global n; n += 1
    body = {"jsonrpc": "2.0", "id": n, "method": method, **({"params": params} if params else {})}
    req = urllib.request.Request("https://digitalmaker.ai/mcp", data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "Accept": "application/json, text/event-stream", "x-dmai-key": KEY})
    try:
        raw = urllib.request.urlopen(req, timeout=120).read().decode()
    except urllib.error.HTTPError as e:
        raw = f"HTTP {e.code}: " + e.read().decode()[:2000]
    return raw
print("key prefix", KEY[:10], "len", len(KEY))
for name, m, p in [("tools", "tools/list", None), ("account", "tools/call", {"name": "get_account", "arguments": {}}),
                   ("options", "tools/call", {"name": "list_video_options", "arguments": {}})]:
    r = rpc(m, p); (OUT / f"dm_{name}.json").write_text(r); print("==", name, r[:600])
