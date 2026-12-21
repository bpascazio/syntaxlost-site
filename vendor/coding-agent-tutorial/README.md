# Build Your Own Coding Agent in Python

Open `index.html` in a browser (it is fully self-contained and works offline).

- `agent.py` – the final agent (same as `chapters/ch08_polish.py`)
- `requirements.txt` – `openai>=1.0`; install with `pip install -r requirements.txt`
- `chapters/` – the complete `agent.py` at the end of each chapter 1–8
- `extras/` – Chapter 10 snippets (search_replace, streaming)
- `test_agent_offline.py` – no-API-key test shown in Chapter 8
- `tests/` – full verification suite (fake OpenAI server + per-chapter checks)
- `tools/` – generator and checker for `index.html`

Re-verify everything (needs `python3 -m venv .venv && .venv/bin/pip install openai`; one test does a real `pip install tabulate` / `pytest`):

    .venv/bin/python tests/run_chapter_tests.py
    .venv/bin/python tests/run_extras_tests.py
    .venv/bin/python test_agent_offline.py
    .venv/bin/python tools/build_html.py && .venv/bin/python tools/verify_html.py
