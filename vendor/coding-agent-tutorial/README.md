# Build a coding agent in Python

The code for the Craftsman lessons at https://syntaxlost.com/tutorials/#tier-craftsman, starting with https://syntaxlost.com/tutorials/coding-agent/.

- `agent.py` – the finished agent (same as `chapters/ch08_polish.py`)
- `requirements.txt` – `openai>=1.0`; install with `pip install -r requirements.txt`
- `chapters/` – the complete `agent.py` at the end of Craftsman lessons 1–8 (`ch01` is lesson 1, and so on)
- `extras/` – the lesson 9 upgrades (search_replace, streaming)
- `test_agent_offline.py` – the no-model test from lesson 8
- `tests/` – the full test suite (a fake OpenAI server and per-lesson checks)

Re-run the tests on a Mac (one test does a real `pip install tabulate`):

    python3 -m venv .venv && .venv/bin/pip install openai
    .venv/bin/python tests/run_chapter_tests.py
    .venv/bin/python tests/run_extras_tests.py
    .venv/bin/python test_agent_offline.py
