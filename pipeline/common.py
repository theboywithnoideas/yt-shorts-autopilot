import json, os, pathlib, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
VIDEO_DIR = ROOT / "video"
RUNS_DIR = ROOT / "runs"
HISTORY = ROOT / "history.json"
MODEL = os.environ.get("CLAUDE_MODEL", "claude-opus-5-5")
FPS = 30


def log(*a):
    print(time.strftime("[%H:%M:%S]"), *a, flush=True)


def save_json(path, obj):
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False))


def load_json(path, default=None):
    path = pathlib.Path(path)
    return json.loads(path.read_text()) if path.exists() else default


def claude():
    import anthropic
    return anthropic.Anthropic(max_retries=4)


def ask_json(system: str, user: str, schema: dict, effort: str = "high", tools=None) -> dict:
    """One Claude call that must return JSON matching `schema` (structured outputs)."""
    client = claude()
    kwargs = dict(
        model=MODEL,
        max_tokens=32000,
        system=system,
        messages=[{"role": "user", "content": user}],
        output_config={"effort": effort, "format": {"type": "json_schema", "schema": schema}},
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
    )
    if tools:
        kwargs["tools"] = tools
    with client.beta.messages.stream(**kwargs) as stream:
        msg = stream.get_final_message()
    if msg.stop_reason == "refusal":
        raise RuntimeError(f"Claude declined: {getattr(msg, 'stop_details', None)}")
    text = "".join(b.text for b in msg.content if b.type == "text")
    return json.loads(text)


def ask_text(system: str, user: str, effort: str = "medium", tools=None) -> str:
    client = claude()
    kwargs = dict(model=MODEL, max_tokens=32000, system=system,
                  messages=[{"role": "user", "content": user}],
                  output_config={"effort": effort},
                  betas=["server-side-fallback-2026-07-01"], fallbacks="default")
    if tools:
        kwargs["tools"] = tools
    messages = kwargs["messages"]
    for _ in range(6):  # handle pause_turn from server tools
        with client.beta.messages.stream(**kwargs) as stream:
            msg = stream.get_final_message()
        if msg.stop_reason == "pause_turn":
            messages.append({"role": "assistant", "content": msg.content})
            continue
        break
    if msg.stop_reason == "refusal":
        raise RuntimeError("Claude declined the request")
    return "".join(b.text for b in msg.content if b.type == "text")
