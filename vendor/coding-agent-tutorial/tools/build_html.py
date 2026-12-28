"""Generate ../index.html from the tested code files. Run: python tools/build_html.py"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from htmllib import (ROOT, added_lines, cmd_row, code_block, esc, extract, read, term_block)  # noqa: E402

CH = {
    1: "chapters/ch01_first_call.py", 2: "chapters/ch02_chat_loop.py",
    3: "chapters/ch03_write_file.py", 4: "chapters/ch04_agent_loop.py",
    5: "chapters/ch05_read_list.py", 6: "chapters/ch06_run_python.py",
    7: "chapters/ch07_safety.py", 8: "chapters/ch08_polish.py",
}
T = json.loads(read("tests/transcripts.json"))
AGENT_LINES = len(read("agent.py").splitlines())


# ------------------------------------------------------------------ helpers
def snippet(n, start, end=None, hint=None, fname="agent.py"):
    src = read(CH[n])
    text = extract(src, start, end)
    prev = read(CH[n - 1]) if n > 1 else None
    add = added_lines(prev, text)
    nonblank = max(1, sum(1 for l in text.splitlines() if l.strip()))
    tag = None
    if prev is not None:
        if len(add) / nonblank >= 0.8:
            tag, add = ("new", "new"), set()
        elif add:
            tag = ("changed", "changed")
    return code_block(text, fname, "python", src=CH[n], mode="snippet", added=add, tag=tag, hint=hint)


def full_file(n, summary):
    src = read(CH[n])
    prev = read(CH[n - 1]) if n > 1 else None
    add = added_lines(prev, src) if prev else set()
    legend = ('<p class="legend"><i></i>Lines with a green bar are new or changed in this chapter.</p>'
              if add else "")
    blk = code_block(src, "agent.py", "python", src=CH[n], mode="full", added=add,
                     tag=("full file", "full"), hint=f"complete file after chapter {n}")
    return f'<details class="full"><summary>{summary}</summary>{legend}{blk}</details>'


def full_open(n, hint=None):
    src = read(CH[n])
    prev = read(CH[n - 1]) if n > 1 else None
    add = added_lines(prev, src) if prev else set()
    return code_block(src, "agent.py", "python", src=CH[n], mode="full", added=add,
                      tag=("full file", "full"), hint=hint)


def sh(text, fname="terminal", hint=None):
    return code_block(text, fname, "sh", mode="free", tag=("shell", "sh"), hint=hint)


def free_py(text, fname, hint=None):
    return code_block(text, fname, "python", mode="free", hint=hint)


def callout(kind, title, body):
    return f'<aside class="callout {kind}"><span class="ttl">{title}</span>{body}</aside>'


def lesson(text, ends=None):
    extra = f"<p><strong>You'll end with:</strong> {ends}</p>" if ends else ""
    return f'<div class="lesson"><span class="lbl">The lesson</span><p>{text}</p>{extra}</div>'


def chapter(n, slug, title, body):
    return (f'<section id="{slug}"><h2><span class="chnum">{n}</span><span>{title}</span>'
            f'<a class="anchor" href="#{slug}" aria-label="Link to this chapter">#</a></h2>{body}</section>')


def h3(slug, text):
    return f'<h3 id="{slug}">{text}<a class="anchor" href="#{slug}" aria-label="Link to this section">#</a></h3>'


def flow(boxes, caption=None):
    parts = []
    for i, (title, sub, hot) in enumerate(boxes):
        if i:
            parts.append('<div class="arrow" aria-hidden="true">&rarr;</div>')
        parts.append(f'<div class="box{" hot" if hot else ""}"><b>{title}</b>{sub}</div>')
    cap = f'<p class="flow-caption">{caption}</p>' if caption else ""
    return f'<div class="flow" role="img" aria-label="{esc(caption or "diagram")}">{"".join(parts)}</div>{cap}'


OFFLINE_TEST = read("test_agent_offline.py")
import subprocess  # noqa: E402
OFFLINE_OUT = subprocess.run([sys.executable, str(ROOT / "test_agent_offline.py")], capture_output=True,
                             text=True, check=True, cwd=ROOT).stdout
SEARCH_REPLACE = read("extras/search_replace.py")
STREAMING = read("extras/streaming.py")
AGENT_PY = read("agent.py")

chapters = []

# ------------------------------------------------------------------ chapter 1
chapters.append(chapter(1, "ch1", "Setup and the first API call", f"""
{lesson("An LLM call is just <strong>a list of messages in, one message out</strong>. Everything an &ldquo;agent&rdquo; does is built on top of that.",
        "a short script that asks the model a question and prints the answer.")}
<p>We'll build everything in a single file called <code>agent.py</code> and grow it one chapter at a time. Before writing code we need three things: a recent Python, an isolated place to install packages, and an API key.</p>

{h3("ch1-setup", "Set up your project, virtual environment and API key")}

<div class="setup" id="setup-checklist">
<div class="setup-head"><span class="ttl">Setup checklist: do this once, before writing any code</span><span class="sub">about 5 minutes</span></div>
<p>You need <strong>Python 3.11 or newer</strong>. Check with <code>python3 --version</code> on macOS/Linux or <code>py --version</code> on Windows. Work through these six steps in order, and use the <strong>Copy</strong> button next to each command.</p>
<ol class="steps">
<li>
<p class="stp-title">Create the project folder and go into it</p>
<div class="cmd-group"><div class="cmd-label">All platforms</div><div class="code cmdrow" data-mode="free"><pre><code>mkdir coding-agent</code></pre><button class="copy" type="button" aria-label="Copy command: mkdir coding-agent">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>cd coding-agent</code></pre><button class="copy" type="button" aria-label="Copy command: cd coding-agent">Copy</button></div></div>
</li>
<li>
<p class="stp-title">Create a virtual environment</p>
<p>A <em>virtual environment</em> (&ldquo;venv&rdquo;) is a private folder of packages for just this project, so nothing you install here can clash with anything else on your computer.</p>
<div class="cmd-group"><div class="cmd-label">macOS / Linux</div><div class="code cmdrow" data-mode="free"><pre><code>python3 -m venv .venv</code></pre><button class="copy" type="button" aria-label="Copy command: python3 -m venv .venv">Copy</button></div></div>
<div class="cmd-group"><div class="cmd-label">Windows</div><div class="code cmdrow" data-mode="free"><pre><code>py -m venv .venv</code></pre><button class="copy" type="button" aria-label="Copy command: py -m venv .venv">Copy</button></div></div>
</li>
<li>
<p class="stp-title">Activate the virtual environment</p>
<div class="cmd-group"><div class="cmd-label">macOS / Linux</div><div class="code cmdrow" data-mode="free"><pre><code>source .venv/bin/activate</code></pre><button class="copy" type="button" aria-label="Copy command: source .venv/bin/activate">Copy</button></div></div>
<div class="cmd-group"><div class="cmd-label">Windows (PowerShell)</div><div class="code cmdrow" data-mode="free"><pre><code>.venv\\Scripts\\activate</code></pre><button class="copy" type="button" aria-label="Copy command: .venv\\Scripts\\activate">Copy</button></div></div>
<div class="cmd-group"><div class="cmd-label">Windows (Command Prompt)</div><div class="code cmdrow" data-mode="free"><pre><code>.venv\\Scripts\\activate.bat</code></pre><button class="copy" type="button" aria-label="Copy command: .venv\\Scripts\\activate.bat">Copy</button></div></div>
<p><strong>Look at your prompt.</strong> When the venv is active it starts with <code>(.venv)</code>, for example <code>(.venv) you@mac coding-agent %</code>. <strong>You need to activate the venv again in every new terminal window or tab you open.</strong> Opening a new terminal does not keep it active, and that is the most common reason for <code>ModuleNotFoundError: No module named 'openai'</code>.</p>
</li>
<li>
<p class="stp-title">Install the <code>openai</code> package</p>
<p>It must be installed <em>into the active venv</em>, so check for <code>(.venv)</code> first.</p>
<div class="cmd-group"><div class="cmd-label">With pip (all platforms)</div><div class="code cmdrow" data-mode="free"><pre><code>pip install openai</code></pre><button class="copy" type="button" aria-label="Copy command: pip install openai">Copy</button></div></div>
<div class="cmd-group"><div class="cmd-label">Alternative: install from requirements.txt</div><div class="code cmdrow" data-mode="free"><pre><code>pip install -r requirements.txt</code></pre><button class="copy" type="button" aria-label="Copy command: pip install -r requirements.txt">Copy</button></div></div>
<p>The second command uses the <code>requirements.txt</code> file from the next step, which lists <code>openai&gt;=1.0</code>. It installs exactly the same thing; pick whichever you like. If <code>pip</code> is not found or seems to install into a different Python, use <code>python3 -m pip install openai</code> (see <a href="#ts-pip">Troubleshooting</a>).</p>
</li>
<li>
<p class="stp-title">Create <code>requirements.txt</code> (optional, but handy)</p>
<p>In your <code>coding-agent</code> folder, create a file called <code>requirements.txt</code> containing this one line. If you downloaded the tutorial folder, the file is already there.</p>
<div class="code" data-src="requirements.txt" data-mode="full"><div class="code-head"><span class="fname">requirements.txt</span><span class="hint">one line</span><button class="copy" type="button" aria-label="Copy requirements.txt to clipboard">Copy</button></div><pre><code>openai&gt;=1.0
</code></pre></div>
</li>
<li>
<p class="stp-title">Set your <code>OPENAI_API_KEY</code></p>
<p>Create a key on the <a href="https://platform.openai.com/api-keys" rel="noopener">OpenAI API keys page</a> and put it in an <strong>environment variable</strong>, so it never appears in your code. Replace <code>sk-...</code> with your key.</p>
<div class="cmd-group"><div class="cmd-label">macOS / Linux</div><div class="code cmdrow" data-mode="free"><pre><code>export OPENAI_API_KEY=sk-...</code></pre><button class="copy" type="button" aria-label="Copy command: export OPENAI_API_KEY=sk-...">Copy</button></div></div>
<div class="cmd-group"><div class="cmd-label">Windows (PowerShell)</div><div class="code cmdrow" data-mode="free"><pre><code>$env:OPENAI_API_KEY = <span class="s">"sk-..."</span></code></pre><button class="copy" type="button" aria-label="Copy command: $env:OPENAI_API_KEY = &quot;sk-...&quot;">Copy</button></div></div>
<div class="cmd-group"><div class="cmd-label">Windows (Command Prompt)</div><div class="code cmdrow" data-mode="free"><pre><code>set OPENAI_API_KEY=sk-...</code></pre><button class="copy" type="button" aria-label="Copy command: set OPENAI_API_KEY=sk-...">Copy</button></div></div>
<p>Environment variables only last for the current terminal session. In a new terminal, set the key again (and re-activate the venv, step 3).</p>
</li>
</ol>
{callout("warn", "Keep your key secret", "<p>Never paste the key into a file you might share or commit to Git. Anyone with it can spend your credit. If it leaks, delete it on the keys page and make a new one.</p>")}
<p>API usage is billed separately from a ChatGPT subscription, so you'll need a little prepaid credit on your API account. The small model we use by default costs very little; a whole tutorial's worth of experiments is typically pocket change.</p>
<p>The <code>openai</code> package is the official Python SDK. This tutorial uses version 1.x or newer (the current API style, with <code>OpenAI()</code> and <code>client.chat.completions.create</code>).</p>
</div>

{h3("ch1-call", "Make the first call")}
<p>Create <code>agent.py</code> and paste this in:</p>
{full_open(1, "chapter 1")}
<p>What each part does:</p>
<ul>
<li><code>MODEL</code> is a constant near the top. It defaults to <code>gpt-4o-mini</code>, and you can switch models without editing code by setting the <code>OPENAI_MODEL</code> environment variable.</li>
<li><code>OpenAI()</code> creates a client. With no arguments it reads <code>OPENAI_API_KEY</code> from your environment.</li>
<li><code>messages</code> is a list of dictionaries. Each has a <code>role</code> (<code>"user"</code> for you, <code>"assistant"</code> for the model, <code>"system"</code> for standing instructions) and some <code>content</code>.</li>
<li>The reply comes back as an object. The text lives at <code>response.choices[0].message.content</code>.</li>
</ul>
{callout("tip", "Before you run: is (.venv) showing?", """<p>Check that your terminal prompt starts with <code>(.venv)</code>. If it doesn't, the venv isn't active. Run <code>source .venv/bin/activate</code> (macOS/Linux) or <code>.venv\\Scripts\\activate</code> (Windows) from your project folder; otherwise you'll get <code>ModuleNotFoundError: No module named 'openai'</code>. On a Mac where <code>python</code> is not found, use <code>python3 agent.py</code>. See <a href="#appendix-c">Troubleshooting</a>.</p>""")}
<p>Run it:</p>
{sh("python agent.py", "terminal")}
{term_block("Welcome to the world of programming! I'm excited to help you take your first steps.", "Example output (your wording will differ)")}
<p>If you see a friendly sentence, your setup works. If you see an error, check <a href="#appendix-c">Troubleshooting</a> at the end.</p>
{callout("note", "Messages in, message out", "<p>That's the whole idea. You send a <em>list</em> of messages; the model sends back <em>one</em> new message. It doesn't remember this call afterwards. The rest of the tutorial is about what we put in that list, and what we do with the reply.</p>")}
"""))

# ------------------------------------------------------------------ chapter 2
chapters.append(chapter(2, "ch2", "A chat loop", f"""
{lesson("The model has <strong>no memory</strong>. The only reason it &ldquo;remembers&rdquo; your conversation is that you resend the whole history every time.",
        "an interactive chat in your terminal, with a system prompt that makes the model a Python coding assistant.")}
<p>Now let's make it interactive. We'll keep a <code>messages</code> list, add every user message and every reply to it, and send the whole list on each turn. We also add a <strong>system prompt</strong>: a message with <code>role: "system"</code> that sets the model's job.</p>
<p>Replace your <code>agent.py</code> with this:</p>
{full_open(2, "chapter 2")}
<p>Three things to notice:</p>
<ol>
<li>The list starts with the system message, and the user and assistant messages are appended after it. The model sees the <strong>entire</strong> list on every call.</li>
<li><code>input()</code> pauses for you to type. We stop on <code>exit</code>, <code>quit</code>, or <kbd>Ctrl</kbd>+<kbd>D</kbd>/<kbd>Ctrl</kbd>+<kbd>C</kbd>, and skip empty lines.</li>
<li>The <code>if __name__ == "__main__":</code> line at the bottom means <code>main()</code> only runs when you run the file directly. That will matter later when we test it.</li>
</ol>
{sh("python agent.py", "terminal")}
{term_block('''Chat with your assistant. Type 'exit' to quit.

you> Write a function that adds two numbers.

agent> Here's a simple function:

def add(a, b):
    return a + b

you> Now make it work for a list of numbers.

agent> Sure, here's a version that sums a list:

def add_all(numbers):
    return sum(numbers)

you> exit''', "Example session (your wording will differ)")}
<p>Notice that the second request, &ldquo;<em>make it work for a list</em>,&rdquo; makes sense only because the first exchange was resent along with it.</p>
{callout("tip", "Try this experiment", "<p>Comment out the line that appends the assistant's reply to <code>messages</code> and chat again. The model instantly forgets what it said last turn. That is the memory: nothing but a Python list.</p>")}
{callout("note", "A growing bill", "<p>Because the whole history is resent each turn, long chats cost more and eventually hit the model's context limit. We'll deal with that in <a href=\"#ch8\">Chapter 8</a>.</p>")}
<p>Right now the assistant can only <em>talk</em> about code. You'd still have to copy it into a file and run it yourself. Let's give it hands.</p>
"""))

# ------------------------------------------------------------------ chapter 3
chapters.append(chapter(3, "ch3", "The first tool: write_file", f"""
{lesson("A <strong>tool</strong> is a function the model asks <em>you</em> to run. The model never touches your disk; it emits a request, your code does the work and reports back.",
        "an assistant that can save the programs it writes into a <code>workspace/</code> folder, safely.")}
<h3 id="ch3-how">How tool calling works</h3>
<p>You describe your functions to the API with a JSON schema in the <code>tools=</code> parameter. When the model decides it needs one, its reply contains <code>tool_calls</code> instead of (or alongside) text. Each call has an <code>id</code>, a function <code>name</code>, and <code>arguments</code> as a <em>JSON string</em>. You run the function, then send the result back as a message with <code>role: "tool"</code> and the matching <code>tool_call_id</code>, and call the model again so it can continue.</p>
{flow([("You", "type a request", False), ("Model", "replies with <code>tool_calls</code>", True), ("Your code", "runs <code>write_file</code>", False), ("<code>role: tool</code>", "result goes into messages", False), ("Model", "sees the result, answers", True)],
      "One round trip of tool calling. The model asks; your code acts.")}

{h3("ch3-sandbox", "Step 1: a workspace the agent can't escape")}
<p>Model-written file paths can't be trusted. If the model (or a sneaky prompt) asks for <code>../../.bashrc</code> or <code>/etc/passwd</code>, we must refuse. So all paths are resolved <em>inside</em> a <code>workspace/</code> folder, and anything that lands outside is rejected. Update the top of your file (the new lines are marked):</p>
{snippet(3, "import json", "def safe_path", hint="imports, constants and the client")}
<p>Then add the path check and the tool itself:</p>
{snippet(3, "def safe_path", "TOOLS = [", hint="add these two functions")}
<p>How <code>safe_path</code> works: <code>WORKSPACE / relative_path</code> joins the paths, and <code>.resolve()</code> collapses any <code>..</code> and follows symlinks to find the <em>real</em> location. Then <code>is_relative_to(WORKSPACE)</code> asks whether that real location is still inside the workspace. If not, we raise an error.</p>
<table>
<thead><tr><th>Model asks for</th><th>Resolves to</th><th>Result</th></tr></thead>
<tbody>
<tr><td><code>hello.py</code></td><td><code>workspace/hello.py</code></td><td>allowed</td></tr>
<tr><td><code>games/snake.py</code></td><td><code>workspace/games/snake.py</code></td><td>allowed (folder is created)</td></tr>
<tr><td><code>../evil.py</code></td><td>the folder <em>above</em> workspace</td><td>blocked</td></tr>
<tr><td><code>/etc/passwd</code></td><td><code>/etc/passwd</code></td><td>blocked</td></tr>
</tbody></table>

{h3("ch3-schema", "Step 2: describe the tool to the model")}
{snippet(3, "TOOLS = [", "def assistant_message", hint="the schema, a lookup table, and a tool runner")}
<p>The <code>description</code> fields matter more than they look: they are how the model decides <em>when</em> to use the tool and <em>what</em> to put in each argument. <code>TOOL_FUNCTIONS</code> maps a tool name to the Python function. <code>run_tool</code> parses the JSON arguments, calls the function with them as keyword arguments, and turns a <code>ValueError</code> (like our path check) into an error message the model can read and react to.</p>

{h3("ch3-history", "Step 3: keep assistant tool calls in the history")}
{snippet(3, "def assistant_message", "def main", hint="a small converter")}
<p>The API requires that every <code>tool</code> message answers a <code>tool_call</code> that appears earlier in the history. So when the model replies with tool calls, we must store that reply in <code>messages</code> too. <code>assistant_message</code> converts the SDK's reply object into a plain dictionary containing only the fields the API accepts back.</p>

{h3("ch3-main", "Step 4: handle tool calls in the chat loop")}
{snippet(3, "def main", "if __name__", hint="replace your main() with this")}
<p>The order matters: <strong>(1)</strong> call the model, <strong>(2)</strong> store its reply, <strong>(3)</strong> if it asked for tools, run each one and append a <code>role: "tool"</code> message with the same <code>tool_call_id</code>, <strong>(4)</strong> call the model again so it can read the results and write its final answer.</p>
{full_file(3, "Show the complete agent.py after chapter 3")}
{sh("python agent.py", "terminal")}
{term_block(T["ch03"], "Example session")}
<p>Check your <code>workspace/</code> folder: <code>hello.py</code> is there. Open it and run it yourself with <code>python workspace/hello.py</code>.</p>
{callout("warn", "A limit we'll fix next", "<p>This version handles exactly <em>one</em> round of tool calls. If the model wants to write two files in sequence, or react to a result with another call, the second round is ignored. The fix is a loop.</p>")}
"""))

# ------------------------------------------------------------------ chapter 4
chapters.append(chapter(4, "ch4", "The agent loop", f"""
{lesson("An <strong>agent</strong> is just a loop: call the model, run whatever tools it requests, repeat until it stops asking. This is the moment your chatbot becomes an agent.",
        "an assistant that can take several steps on its own to finish a task.")}
<p>We'll move the model-calling into a function, <code>run_agent</code>, that loops. Each pass: call the model, store the reply, and if there are no tool calls we're done; otherwise run the tools, append their results, and go around again.</p>
<p>First add a limit near the top of the file. Models occasionally get stuck repeating themselves, and every loop costs money, so we cap the number of steps per request:</p>
{snippet(4, "MAX_STEPS = 10", None, hint="add below MODEL")}
<p>Then replace <code>main()</code> with these two functions:</p>
{snippet(4, "def run_agent", "if __name__", hint="replace main() with run_agent() and a shorter main()")}
<p>The key line is <code>if not msg.tool_calls: return</code>: <em>no tool calls means the model is finished talking</em>. The <code>for</code> loop with <code>MAX_STEPS</code> guarantees we eventually stop even if it never does. Notice that <code>main()</code> got simpler. It now just appends the user's message and hands the list to <code>run_agent</code>, which updates the same list in place.</p>
{full_file(4, "Show the complete agent.py after chapter 4")}
{term_block(T["ch04"], "Example session")}
{callout("tip", "Why a step limit and not &ldquo;loop forever&rdquo;?", "<p>The model decides when to stop, and models are not perfectly reliable. A hard cap is a seatbelt. Ten steps is plenty for small programs; raise it if you build larger things.</p>")}
<p>Our agent can write files, but it can't see what it wrote. If you ask it to &ldquo;change hello.py&rdquo; it has to guess the contents. Next, eyes.</p>
"""))

# ------------------------------------------------------------------ chapter 5
chapters.append(chapter(5, "ch5", "Reading and listing files", f"""
{lesson("Agents work best when they can <strong>look at the state of the world</strong> before they act. For a coding agent, that means seeing what's in the workspace.",
        "an assistant that can inspect and edit its own earlier work instead of starting over.")}
<p>We'll add two read-only tools, <code>read_file(path)</code> and <code>list_files()</code>. They reuse <code>safe_path</code>, so the same escape protections apply.</p>
<p>Because we're about to have five tools, the long JSON schema from Chapter 3 would get repetitive. So we also add a tiny helper, <code>tool_spec</code>, that builds the schema for tools whose arguments are all strings.</p>
{snippet(5, "def existing_file", "def tool_spec", hint="add after write_file()")}
<p><code>existing_file</code> is a small shared helper: resolve the path safely, then make sure the file is really there. <code>list_files</code> walks the workspace and returns one relative path per line.</p>
{snippet(5, "def tool_spec", "def run_tool", hint="replace the old TOOLS list and TOOL_FUNCTIONS")}
<p>This replaces the long <code>TOOLS = [...]</code> literal from Chapter 3. It describes exactly the same <code>write_file</code> tool, just more compactly. Note that <code>list_files</code> takes no arguments, so it gets an empty <code>properties</code> object.</p>
<p>Finally, tell the model about its new abilities by extending the system prompt:</p>
{snippet(5, "SYSTEM_PROMPT = (", "WORKSPACE", hint="update the system prompt")}
{full_file(5, "Show the complete agent.py after chapter 5")}
{term_block(T["ch05"], "Example session")}
<p>The model looked around (<code>list_files</code>), read the file, then wrote an updated version, three steps with no human involved. This is the loop from Chapter 4 paying off.</p>
{callout("note", "Errors are information", "<p>If the model asks to read a file that doesn't exist, we raise an error and <code>run_tool</code> sends the message back as the tool result. The model reads it and tries something else, exactly like you would. We'll make this robust for <em>every</em> kind of failure in Chapter 8.</p>")}
"""))

# ------------------------------------------------------------------ chapter 6
chapters.append(chapter(6, "ch6", "Running programs", f"""
{lesson("When the agent can <strong>run its own code and read the errors</strong>, it can fix its own mistakes. Write &rarr; run &rarr; read the error &rarr; fix is the heart of every coding agent.",
        "an agent that writes a program, runs it, and iterates until it works.")}
<p>We'll add <code>run_python(path)</code>. It uses Python's <code>subprocess.run</code> to start a separate Python process, wait for it, and collect what it printed.</p>
<p>First, two imports and a timeout constant at the top of the file:</p>
{snippet(6, "import json", "from openai", hint="add subprocess and sys")}
{snippet(6, "MAX_STEPS = 10", "SYSTEM_PROMPT = (", hint="add RUN_TIMEOUT")}
<p>Then the tool:</p>
{snippet(6, "def format_result", "def tool_spec", hint="add after list_files()")}
<p>The details are worth understanding:</p>
<ul>
<li><code>[sys.executable, path]</code> runs the file with the <em>same Python that's running the agent</em> (your venv), so there's no ambiguity about which <code>python</code>.</li>
<li><code>cwd=WORKSPACE</code> makes the program think it lives in the workspace, so files it creates land there.</li>
<li><code>capture_output=True, text=True</code> collects stdout and stderr as strings instead of printing them.</li>
<li><code>timeout=RUN_TIMEOUT</code> kills programs that run too long (an infinite loop, say) after 30 seconds. We catch <code>TimeoutExpired</code> and report it.</li>
<li><code>stdin=subprocess.DEVNULL</code> means a program that calls <code>input()</code> fails immediately with <code>EOFError</code> instead of hanging forever waiting for a keyboard that nobody is typing on.</li>
<li>We return <strong>stdout, stderr and the exit code</strong>. Exit code <code>0</code> means success; anything else means failure. The model uses the traceback in stderr to work out what went wrong.</li>
</ul>
<p>Register the tool, and tell the model to use it:</p>
{snippet(6, '    tool_spec("run_python"', None, hint="add to the end of the TOOLS list")}
{snippet(6, '    "run_python": run_python', None, hint="add to TOOL_FUNCTIONS")}
{snippet(6, "SYSTEM_PROMPT = (", "WORKSPACE", hint="update the system prompt")}
{full_file(6, "Show the complete agent.py after chapter 6")}

{h3("ch6-loop", "Watch it fix its own bug")}
<p>Ask for something simple and watch. In this example session the model's first attempt contains a typo, <code>mesage</code> instead of <code>message</code>. It runs the program, reads the traceback, and corrects itself without any help from you:</p>
{term_block(T["ch06"], "Example session")}
{callout("warn", "This version runs code without asking", "<p>Stop and think about what you just built. The model writes a program and your computer immediately runs it, with <em>your</em> permissions. Please don't use this version for anything beyond experiments. The next chapter fixes that.</p>")}
"""))

# ------------------------------------------------------------------ chapter 7
chapters.append(chapter(7, "ch7", "Safety", f"""
{lesson("Running code that a language model wrote is <strong>running code you haven't read</strong>. Add friction: limits, a jail, and a human who says yes.",
        "an agent that shows you each program and waits for your approval before running it.")}
<h3 id="ch7-risks">What can go wrong?</h3>
<p>Models are usually well-behaved, but they make mistakes, and they can be steered by text they read (for example, a file or web page with hidden instructions). A program that ran with your permissions could, in the worst case:</p>
<ul>
<li>delete or overwrite your files, or fill your disk;</li>
<li>read private files (such as <code>~/.ssh</code> or your browser data) and send them somewhere over the network;</li>
<li>read your API key out of the environment variables;</li>
<li>run forever, or use all your memory or CPU;</li>
<li>install and run other software.</li>
</ul>
{callout("danger", "Be honest about what this tutorial's protections are", "<p>Everything below makes accidents less likely and gives you a chance to review. <strong>None of it is a real sandbox.</strong> A program you approve still runs as you, and can still touch any file you can. Only run programs you've read and understand, and don't point this at anything sensitive.</p>")}

<h3 id="ch7-layers">The layers we already have, and one we're adding</h3>
<table>
<thead><tr><th>Protection</th><th>What it does</th><th>Added in</th></tr></thead>
<tbody>
<tr><td>Workspace jail</td><td>File tools can't read or write outside <code>workspace/</code> (path traversal and symlink escapes are rejected)</td><td>Ch. 3</td></tr>
<tr><td>Timeout</td><td>Runaway programs are killed after 30 seconds</td><td>Ch. 6</td></tr>
<tr><td>Closed stdin</td><td>Programs can't hang waiting for input</td><td>Ch. 6</td></tr>
<tr><td>Step limit</td><td>The agent can't loop forever</td><td>Ch. 4</td></tr>
<tr><td><strong>y/N confirmation</strong></td><td><strong>You see the code and decide whether it runs</strong></td><td><strong>This chapter</strong></td></tr>
<tr><td><strong>Key scrubbing</strong></td><td><strong>The program doesn't inherit <code>OPENAI_API_KEY</code></strong></td><td><strong>This chapter</strong></td></tr>
</tbody></table>
<p>Note that the jail only limits the <em>file tools</em>. Once a Python program is running, nothing stops it from opening <code>/etc/passwd</code> by itself. That's why the confirmation step matters most.</p>

{h3("ch7-confirm", "Add the confirmation prompt")}
<p>Add one import and a tiny <code>confirm</code> helper. Notice that the default is <strong>No</strong>: pressing Enter without typing anything refuses.</p>
{snippet(7, "import json", "from openai", hint="add textwrap")}
{snippet(7, "def confirm", "def format_result", hint="add above format_result()")}
<p>Now change <code>run_python</code> so it shows the program, asks, and hides your API key from the child process. The changed lines are marked:</p>
{snippet(7, "def run_python", "def tool_spec", hint="replace run_python()")}
<p>If you answer anything other than <code>y</code> or <code>yes</code>, the tool returns &ldquo;The user declined to run this program.&rdquo; to the model, which then knows to stop or ask you what to do instead. The <code>env=env</code> argument passes a copy of your environment variables <em>minus</em> <code>OPENAI_API_KEY</code>, so a script can't simply read and print or leak it.</p>
{full_file(7, "Show the complete agent.py after chapter 7")}
{term_block(T["ch07"], "You answer y, and it runs")}
{term_block(T["ch07_no"], "You answer n, and it doesn't")}

{h3("ch7-more", "Optional: stronger isolation")}
<p>If you want something sturdier than &ldquo;read it and press y&rdquo;, there are two common upgrades.</p>
<p><strong>A separate virtual environment.</strong> Create a second venv just for the agent's programs (<code>python3 -m venv agent-venv</code>) and run programs with <em>its</em> Python by replacing <code>sys.executable</code> in the <code>subprocess.run</code> call with the path to <code>agent-venv/bin/python</code> (on Windows, <code>agent-venv\\Scripts\\python.exe</code>). Anything the agent installs then stays out of your main environment. This protects your Python packages, not your files.</p>
<p><strong>A Docker container.</strong> Running each program in a container with no network and only the workspace folder mounted limits the damage a bad program can do. The command line looks like this:</p>
{sh('docker run --rm --network none -v "$PWD/workspace:/work" -w /work python:3.12-slim python hello.py', "terminal", "untested sketch")}
<p>To use it, you'd replace the argument list in <code>run_python</code> with <code>["docker", "run", "--rm", "--network", "none", "-v", f"{{WORKSPACE}}:/work", "-w", "/work", "python:3.12-slim", "python", path]</code>. Programs that need extra packages then need an image that has them.</p>
{callout("note", "Untested here", "<p>The Docker and separate-venv snippets in this section are sketches. Unlike the rest of the tutorial's code, they weren't run in our test suite. Try them on something harmless first.</p>")}
"""))

# ------------------------------------------------------------------ chapter 8
chapters.append(chapter(8, "ch8", "Polish", f"""
{lesson("A prototype becomes a <em>tool you can live with</em> when it's readable, tolerant of failure, and doesn't blow up on long sessions.",
        "the finished agent, about {AGENT_LINES} lines in a single file.")}
<p>Four improvements, each small:</p>
<ol class="steps">
<li><strong>Readable tool logs</strong> so you can follow what the agent is doing.</li>
<li><strong>Graceful error handling</strong> so a bad tool call never crashes the program.</li>
<li><strong>Trimmed history</strong> so long sessions don't run out of context (or money).</li>
<li><strong>An optional <code>install_package</code> tool</strong> that asks before running <code>pip</code>.</li>
</ol>

{h3("ch8-imports", "Imports and constants")}
<p>Add <code>re</code> (for validating package names) and <code>openai</code> (so we can catch its errors), plus two new limits:</p>
{snippet(8, "import json", "client = OpenAI()", hint="update the imports and constants at the top")}

{h3("ch8-errors", "1 and 2: readable logs and error handling")}
<p>Replace <code>run_tool</code> with a version that prints a tidy log line and <strong>catches every exception</strong>. Whatever goes wrong (unknown tool name, malformed JSON from the model, a missing argument, a missing file) the model gets an <code>Error: ...</code> message as the tool result and can adjust, instead of your program crashing:</p>
{snippet(8, "def describe_args", "def assistant_message", hint="add describe_args() and replace run_tool()")}
<p><code>describe_args</code> shortens long values, so writing a 200-line file prints one tidy line instead of flooding your screen. After each call we print a short preview of the result (the first few lines), which is how you see a program's output as it happens. Note that we also <code>clip</code> the result, which we define next.</p>

{h3("ch8-history", "3: keep outputs and history under control")}
<p>Two protections against runaway context. <code>clip</code> cuts off giant outputs (a program that prints 50,000 lines shouldn't be fed to the model in full). <code>trim_history</code> drops the oldest messages once the list gets long:</p>
{snippet(8, "def clip", "def tool_spec", hint="add above tool_spec()")}
<p>The subtle part is the <code>while</code> loop in <code>trim_history</code>. The API rejects a conversation that contains a <code>tool</code> result without the assistant message that requested it. If we trimmed in the middle of an exchange, we'd leave such an orphan behind. So after cutting, we skip forward to the next <em>user</em> message, which is always a safe place to start. The system prompt at index&nbsp;0 is always kept.</p>
<p>Now call it at the start of each step in <code>run_agent</code>, and catch API failures (bad key, rate limit, no internet) in <code>main</code> so that they print a message instead of ending your session:</p>
{snippet(8, "def run_agent", "def main", hint="one new line in run_agent()")}
{snippet(8, "def main", "if __name__", hint="a try/except around run_agent() in main()")}

{h3("ch8-install", "4: an optional install_package tool")}
<p>Sometimes a program needs a third-party library (<code>requests</code>, <code>pandas</code>). This tool lets the agent ask for one, <em>but only if you approve</em>:</p>
{snippet(8, "def install_package", "def clip", hint="add above clip()")}
<p>Two safety details: the package name is checked against a strict pattern (letters, digits, dots, dashes and underscores), so the model can't smuggle in a pip option like <code>--index-url=...</code>; and the install runs in <em>your venv</em> using <code>sys.executable -m pip</code>, which is the same Python that runs the generated programs. Register it, and mention it in the system prompt:</p>
{snippet(8, '    tool_spec("install_package"', None, hint="add to the end of the TOOLS list")}
{snippet(8, '    "install_package": install_package', None, hint="add to TOOL_FUNCTIONS")}
{snippet(8, "SYSTEM_PROMPT = (", "WORKSPACE", hint="update the system prompt")}
{callout("warn", "Installing packages is running someone else's code", "<p><code>pip install</code> can execute arbitrary code from the package. Only say <kbd>y</kbd> to packages you recognise. If you'd rather the agent never install anything, simply don't add this tool.</p>")}

{full_file(8, "Show the complete agent.py after chapter 8 (the final version)")}
<p>The same file is in <a href="#appendix-a">Appendix A</a>. Here's the polished agent in action:</p>
{term_block(T["ch08"], "Example session")}
{term_block(T["ch08_err"], "A tool error, handled gracefully")}

{h3("ch8-offline", "Sidebar: test it without an API key")}
<p>You don't need to spend a cent to check that your tools work. Because <code>agent.py</code> only talks to the API through <code>client.chat.completions.create</code>, we can swap that one function for a fake that returns scripted replies. The test below pretends to be a model that writes a hello-world script, runs it, tries to escape the workspace, lists files, then says it's done. It then checks that every tool did its job and that the escape attempt was blocked.</p>
<p>Save this next to <code>agent.py</code> as <code>test_agent_offline.py</code> and run <code>python test_agent_offline.py</code>:</p>
<div class="code-wrap">{code_block(OFFLINE_TEST, "test_agent_offline.py", "python", src="test_agent_offline.py", mode="full", hint="no API key needed")}</div>
{term_block(OFFLINE_OUT, "Expected output")}
<p>It works because the fake returns real <code>ChatCompletion</code> objects, built from the same types the SDK uses, so <code>agent.py</code> can't tell the difference. The test also swaps <code>agent.confirm</code> for a function that always says yes, since there's no human at the keyboard.</p>
"""))

# ------------------------------------------------------------------ chapter 9
chapters.append(chapter(9, "ch9", "Demo projects", f"""
{lesson("A good agent prompt describes <strong>the outcome and how to check it</strong>. Remember that the agent runs programs with no keyboard and no arguments, so it verifies its work by running scripts that print results.",
        "three projects to try, and a feel for what the agent does well and badly.")}
<p>Start the agent, and paste in one of these prompts. Expect it to write files, ask you <code>Run it? [y/N]</code>, and sometimes fail and retry. Seeing it fail and recover is the fun part. Press <kbd>y</kbd> for programs you've read and are happy with.</p>

{h3("ch9-todo", "Project 1: a command-line to-do app")}
{sh("""Write a command-line to-do app in todo.py. It should store tasks in todos.json and provide add(text), list_tasks() and done(number) functions, plus a main() that handles the commands "add", "list" and "done" from sys.argv. Then write demo.py that imports those functions, adds two tasks, marks one done, and prints the list, and run demo.py to prove it works.""", "prompt", "paste into the agent")}
<p><strong>What to expect:</strong> two or three files in <code>workspace/</code> (<code>todo.py</code>, <code>demo.py</code>, and <code>todos.json</code> after the demo runs). The agent can't pass command-line arguments (<code>run_python</code> only takes a path), which is why the prompt asks for a <code>demo.py</code> that exercises the functions directly. Try the real thing yourself afterwards:</p>
{sh('''cd workspace
python todo.py add "buy milk"
python todo.py list''', "terminal", "run it yourself")}

{h3("ch9-csv", "Project 2: a CSV summarizer")}
{sh("""Create a small sample sales.csv with columns date, product, quantity and price (at least 10 rows, a few products). Then write summarize.py that reads sales.csv using only the standard library and prints the total revenue, the best-selling product by quantity, and the average order value. Run it and show me the output.""", "prompt", "paste into the agent")}
<p><strong>What to expect:</strong> the agent writes <code>sales.csv</code> with <code>write_file</code> (it has no other way to create data), then writes and runs <code>summarize.py</code>. If it uses the <code>csv</code> module you'll see no install prompt; if it reaches for <code>pandas</code> it will ask permission to install it, which is a good moment to say <kbd>n</kbd> and see it adapt.</p>

{h3("ch9-game", "Project 3: a small game")}
{sh("""Write a number-guessing game in guess.py. Put the game logic in a function play(get_guess, secret) that returns the number of attempts, and a main() that calls it using input() and a random secret between 1 and 100. Then write test_guess.py that plays the game automatically with a scripted list of guesses and asserts the attempt count, and run test_guess.py.""", "prompt", "paste into the agent")}
<p><strong>What to expect:</strong> the agent can't play an interactive game (its programs get no keyboard), so the prompt asks for a testable design: logic in a function, plus an automatic test it can run. When it's done, play it yourself in your own terminal:</p>
{sh("""cd workspace
python guess.py""", "terminal", "run it yourself")}
{callout("tip", "Tips for better results", """<ul>
<li>Ask for a <strong>way to verify</strong> the result (&ldquo;then run it and show me the output&rdquo;). Agents that check their work are much more reliable.</li>
<li>Keep requests <strong>small and specific</strong>, then iterate: &ldquo;now add a <code>--sort</code> option&rdquo; works well because the agent can read what it wrote.</li>
<li>If it's going in circles, press <kbd>Ctrl</kbd>+<kbd>C</kbd>, start a fresh session, and rephrase.</li>
<li>Not every attempt succeeds. Cheaper models especially can write code that fails several times in a row. Try setting <code>OPENAI_MODEL</code> to a stronger model for harder tasks.</li>
</ul>""")}
"""))

# ------------------------------------------------------------------ chapter 10
chapters.append(chapter(10, "ch10", "Next steps", f"""
{lesson("You now have the same skeleton every coding agent uses: a model, a loop, tools, and guardrails. Everything else is variations on those four things.",
        "five upgrades you can add, in any order.")}
<p>The snippets in this chapter were tested by patching them into <code>agent.py</code> and running them against a fake API server, but each one deserves some experimenting on your side.</p>

{h3("ch10-edit", "1. A search_replace tool for small edits")}
<p>Right now, to change one line the agent must rewrite the whole file with <code>write_file</code>. That's slow and risky for big files. A <em>search and replace</em> tool lets it change just one piece of text. Requiring the old text to match <strong>exactly once</strong> prevents the classic mistake of editing the wrong spot:</p>
{code_block(SEARCH_REPLACE, "extras/search_replace.py", "python", src="extras/search_replace.py", mode="full", hint="add to agent.py")}

{h3("ch10-tests", "2. Running tests")}
<p>You don't need a new tool: you need the agent to <em>write tests</em> and a tiny runner. With <code>pytest</code> installed (the agent can use <code>install_package</code> for that), have the agent create this file and run it with <code>run_python</code>:</p>
{free_py('''import pytest

raise SystemExit(pytest.main(["-q", "-p", "no:cacheprovider"]))
''', "workspace/run_tests.py", "the agent writes this")}
<p>Then prompt: <em>&ldquo;Write the function in calc.py and a pytest file for it, then write run_tests.py as described and run it until everything passes.&rdquo;</em> Test-driven prompting like this makes the write-run-fix loop far more reliable, because the model gets a precise pass/fail signal.</p>

{h3("ch10-plan", "3. Plan, then act")}
<p>For bigger tasks, have the model announce a plan and wait for your thumbs-up before writing code. This costs nothing but one extra sentence in the system prompt, because a reply without tool calls simply ends the turn and hands control back to you:</p>
{free_py('''SYSTEM_PROMPT = (
    "You are a coding assistant that writes Python programs. "
    "Save every program you write into a file with the write_file tool. "
    "Use list_files and read_file to look at existing work before changing it. "
    "After writing a program, run it with run_python, read the output, "
    "and fix any errors you see. If a program needs a third-party library, "
    "use install_package first. "
    "Before you write any code, reply with a short numbered plan and wait for "
    "the user to say go."
)''', "agent.py", "extend SYSTEM_PROMPT")}

{h3("ch10-stream", "4. Streaming replies")}
<p>Instead of waiting for the whole answer, you can print words as they arrive. With <code>stream=True</code> the API sends small chunks. Text arrives as <code>delta.content</code>; tool calls arrive in <em>fragments</em> (an id and name first, then the JSON arguments in pieces) that you stitch together by <code>index</code>. This replaces <code>run_agent</code>:</p>
{code_block(STREAMING, "extras/streaming.py", "python", src="extras/streaming.py", mode="full", hint="replaces run_agent()")}

{h3("ch10-base-url", "5. Other models with an OpenAI-compatible base_url")}
<p>Many providers and local servers (for example Ollama, LM Studio, vLLM, or OpenRouter) speak the same chat-completions protocol. You can point the same agent at them just by changing where the client connects. No code edits needed:</p>
<div class="twocol">
{sh('''export OPENAI_BASE_URL="http://localhost:11434/v1"
export OPENAI_API_KEY="anything"
export OPENAI_MODEL="llama3.1"
python agent.py''', "macOS / Linux", "example: a local Ollama server")}
{sh('''$env:OPENAI_BASE_URL = "http://localhost:11434/v1"
$env:OPENAI_API_KEY = "anything"
$env:OPENAI_MODEL = "llama3.1"
python agent.py''', "Windows (PowerShell)", "example: a local Ollama server")}
</div>
<p>Or in code, replace <code>client = OpenAI()</code> with:</p>
{free_py('client = OpenAI(base_url="http://localhost:11434/v1", api_key="anything")', "agent.py", "explicit version")}
{callout("warn", "Tool calling support varies", "<p>The model must support tool calling, and smaller local models are noticeably worse at it. Expect more malformed arguments, which is a good test of the error handling from Chapter 8. Check your provider's documentation for the right URL and model names.</p>")}

{h3("ch10-more", "More ideas")}
<ul>
<li>Let <code>run_python</code> accept command-line arguments, or add a general <code>run_command</code> tool (with confirmation!).</li>
<li>Save and reload conversations as JSON.</li>
<li>Show a diff and ask for approval before overwriting an existing file.</li>
<li>Count tokens, or read <code>response.usage</code>, to show what each session costs.</li>
<li>Add a web-search or HTTP-fetch tool. Anything you add that reads outside text also opens the door to prompt injection, so keep the confirmation step.</li>
</ul>

{h3("ch10-harness", f"From this {AGENT_LINES}-line agent to Claude Code")}
<p>Architecturally, this {AGENT_LINES}-line chat + tools + loop is the same core engine behind tools like Claude Code and Cursor. What separates it from a production coding agent is the <strong>harness</strong> built around that loop:</p>
<ul>
<li><strong>A real toolbelt.</strong> Swap <code>run_python</code> for a general shell tool (<code>git</code>, tests, builds, linters). Add fast <code>ripgrep</code>/<code>glob</code> search across big repos, read files by line range, and make <code>search_replace</code> (in <code>extras/</code>) the default edit tool instead of rewriting whole files.</li>
<li><strong>Context management and prompt caching.</strong> Truncate huge command outputs, cache the prompt prefix so repeated turns stay fast and cheap, and compact older history before the context window fills up.</li>
<li><strong>Project instructions and session memory.</strong> Auto-load repo rules (<code>CLAUDE.md</code> / <code>AGENTS.md</code>), pull in on-demand skills, and save or resume sessions on disk.</li>
<li><strong>Tiered permissions and undo.</strong> Turn <code>[y/N]</code> into allow/deny rules (auto-approve reads, ask on destructive shell commands), run the agent in an OS or container sandbox, and keep git checkpoints so a bad turn is easy to roll back.</li>
<li><strong>Subagents and parallel work.</strong> Run read/search tool calls in parallel, track a plan on multi-file refactors, and hand noisy exploration to subagents with their own context window.</li>
<li><strong>MCP and external tools.</strong> Plug in the MCP client from Journeyman Tutorials 3–4 so the agent can pull live docs, issues, or pull requests alongside local code.</li>
<li><strong>Terminal polish.</strong> Stream replies (<code>extras/streaming.py</code>), show colored diffs before applying edits, and interrupt or steer mid-run without killing the session.</li>
</ul>
<p>The rest of the <a href="/tutorials/">Craftsman, Master, and Industrial Revolution</a> pathways on this site pick those harness pieces up one by one.</p>
<p>Happy building!</p>
"""))

# ------------------------------------------------------------------ appendices
appendix_a = f"""<section id="appendix-a"><h2><span class="chnum">A</span><span>The complete agent.py</span><a class="anchor" href="#appendix-a" aria-label="Link to this section">#</a></h2>
<p>This is the final file, <strong>{AGENT_LINES} lines</strong>. If you got lost along the way, replace your <code>agent.py</code> with this one. It's the same code as the chapter 8 file, and it's the version that was tested.</p>
{code_block(AGENT_PY, "agent.py", "python", src="agent.py", mode="full", tag=("final", "full"), hint="complete, tested")}
<p>Run it with <code>python agent.py</code> (or <code>python3 agent.py</code> on a Mac where <code>python</code> isn't found). Everything the agent writes lands in a <code>workspace/</code> folder next to wherever you ran the command.</p>
{callout("tip", "Before you run the finished agent", """<p>Make sure you did the <a href="#setup-checklist">setup checklist</a> in Chapter 1 and that your prompt starts with <code>(.venv)</code>. If you opened a new terminal, activate the venv again and set <code>OPENAI_API_KEY</code> again. If you see <code>ModuleNotFoundError: No module named 'openai'</code>, see <a href="#ts-openai">the fix in Troubleshooting</a>.</p>""")}
</section>"""

appendix_b = """<section id="appendix-b"><h2><span class="chnum">B</span><span>Files and how this was tested</span><a class="anchor" href="#appendix-b" aria-label="Link to this section">#</a></h2>
<p>This page is generated from real files, and every code block here is checked byte for byte against them. If you downloaded the tutorial folder, you have:</p>
<table>
<thead><tr><th>File</th><th>What it is</th></tr></thead>
<tbody>
<tr><td><code>index.html</code></td><td>this tutorial</td></tr>
<tr><td><code>agent.py</code></td><td>the final agent from Appendix A</td></tr>
<tr><td><code>requirements.txt</code></td><td>lists <code>openai&gt;=1.0</code>, for <code>pip install -r requirements.txt</code></td></tr>
<tr><td><code>chapters/ch01_first_call.py</code> &hellip; <code>ch08_polish.py</code></td><td>the complete <code>agent.py</code> as it stands at the end of each chapter (Chapters 9 and 10 add no new base code)</td></tr>
<tr><td><code>extras/</code></td><td>the Chapter 10 snippets</td></tr>
<tr><td><code>test_agent_offline.py</code></td><td>the no-API-key test from Chapter 8</td></tr>
<tr><td><code>tests/</code></td><td>the full test suite used to verify the tutorial: a fake OpenAI server that checks every request the agent sends is well-formed, and scripts that run each chapter&rsquo;s code against it</td></tr>
</tbody></table>
<p>The tests ran each chapter's file as a real program, with the real <code>openai</code> SDK, against a local fake server standing in for the API. That covered writing, reading and listing files, the write-run-fix loop, blocked path traversal (<code>../</code>, absolute paths and symlinks), the timeout, the y/N prompt (including that an empty answer means no), hiding the API key from child processes, error handling, history trimming, and a real <code>pip install</code>. The code was run on Python 3.13 with the current <code>openai</code> SDK; it uses nothing newer than Python 3.9 features, but it was not run on other Python versions. What it could not do is talk to the real OpenAI API, so the &ldquo;Example session&rdquo; transcripts show real log formatting but scripted model replies. Your model's wording and choices will differ.</p>
</section>"""

appendix_c = """<section id="appendix-c"><h2><span class="chnum">C</span><span>Troubleshooting</span><a class="anchor" href="#appendix-c" aria-label="Link to this section">#</a></h2>
<p>The problems people hit most often when first running the agent, and how to fix them.</p>

<h3 id="ts-openai">ModuleNotFoundError: No module named 'openai'</h3>
<div class="term"><div class="term-head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="ttl">Error</span></div><pre><code>Traceback (most recent call last):
  File "/Users/bpascazio/code/coding-agent/agent.py", line 3, in &lt;module&gt;
    from openai import OpenAI
ModuleNotFoundError: No module named 'openai'
</code></pre></div>
<p><strong>Cause:</strong> The Python that ran <code>agent.py</code> can't see the <code>openai</code> package. Almost always this means the virtual environment isn't active in this terminal. For example, you opened a new terminal window or tab, or closed and reopened the editor, after doing the setup. It can also mean <code>pip install openai</code> installed into a <em>different</em> Python than the one running the script.</p>
<p><strong>Fix:</strong> Go to your project folder, activate the venv, make sure the prompt shows <code>(.venv)</code>, install the package, and run the script again:</p>
<div class="cmd-group"><div class="cmd-label">macOS / Linux</div><div class="code cmdrow" data-mode="free"><pre><code>cd coding-agent</code></pre><button class="copy" type="button" aria-label="Copy command: cd coding-agent">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>source .venv/bin/activate</code></pre><button class="copy" type="button" aria-label="Copy command: source .venv/bin/activate">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>pip install openai</code></pre><button class="copy" type="button" aria-label="Copy command: pip install openai">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>python agent.py</code></pre><button class="copy" type="button" aria-label="Copy command: python agent.py">Copy</button></div></div>
<div class="cmd-group"><div class="cmd-label">Windows (PowerShell)</div><div class="code cmdrow" data-mode="free"><pre><code>cd coding-agent</code></pre><button class="copy" type="button" aria-label="Copy command: cd coding-agent">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>.venv\\Scripts\\activate</code></pre><button class="copy" type="button" aria-label="Copy command: .venv\\Scripts\\activate">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>pip install openai</code></pre><button class="copy" type="button" aria-label="Copy command: pip install openai">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>python agent.py</code></pre><button class="copy" type="button" aria-label="Copy command: python agent.py">Copy</button></div></div>
<p>To check which Python you are using and whether it has <code>openai</code>, run:</p>
<div class="cmd-group"><div class="cmd-label">Check</div><div class="code cmdrow" data-mode="free"><pre><code>python3 --version</code></pre><button class="copy" type="button" aria-label="Copy command: python3 --version">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>python3 -c <span class="s">"import openai; print(openai.__version__)"</span></code></pre><button class="copy" type="button" aria-label="Copy command: python3 -c &quot;import openai; print(openai.__version__)&quot;">Copy</button></div></div>
<p>The second command should print the installed version number. If it prints <code>ModuleNotFoundError</code> instead, install with <code>python3 -m pip install openai</code> and try again. (On Windows, replace <code>python3</code> with <code>py</code> or <code>python</code>.)</p>

<h3 id="ts-key">Missing or invalid API key</h3>
<p>You may see one of these:</p>
<ul>
<li><code>openai.OpenAIError: The api_key client option must be set ...</code> (raised when the program starts): the <code>OPENAI_API_KEY</code> variable isn't set in <em>this</em> terminal.</li>
<li><code>openai.AuthenticationError: Error code: 401 - ... Incorrect API key provided</code> (raised when the first request is sent): the key is wrong, revoked, or has a typo, extra space or stray quotes.</li>
</ul>
<p><strong>Fix:</strong> Set the key again in the terminal you're using (see <a href="#setup-checklist">setup checklist step 6</a>), and check it for typos:</p>
<div class="cmd-group"><div class="cmd-label">macOS / Linux</div><div class="code cmdrow" data-mode="free"><pre><code>export OPENAI_API_KEY=sk-...</code></pre><button class="copy" type="button" aria-label="Copy command: export OPENAI_API_KEY=sk-...">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>echo $OPENAI_API_KEY</code></pre><button class="copy" type="button" aria-label="Copy command: echo $OPENAI_API_KEY">Copy</button></div></div>
<div class="cmd-group"><div class="cmd-label">Windows (PowerShell)</div><div class="code cmdrow" data-mode="free"><pre><code>$env:OPENAI_API_KEY = <span class="s">"sk-..."</span></code></pre><button class="copy" type="button" aria-label="Copy command: $env:OPENAI_API_KEY = &quot;sk-...&quot;">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>echo $env:OPENAI_API_KEY</code></pre><button class="copy" type="button" aria-label="Copy command: echo $env:OPENAI_API_KEY">Copy</button></div></div>
<div class="cmd-group"><div class="cmd-label">Windows (Command Prompt)</div><div class="code cmdrow" data-mode="free"><pre><code>set OPENAI_API_KEY=sk-...</code></pre><button class="copy" type="button" aria-label="Copy command: set OPENAI_API_KEY=sk-...">Copy</button></div><div class="code cmdrow" data-mode="free"><pre><code>echo %OPENAI_API_KEY%</code></pre><button class="copy" type="button" aria-label="Copy command: echo %OPENAI_API_KEY%">Copy</button></div></div>
<p>If the key still doesn't work, create a new one on the <a href="https://platform.openai.com/api-keys" rel="noopener">API keys page</a>. Note that a ChatGPT subscription doesn't include API credit.</p>

<h3 id="ts-python">python vs python3 on a Mac</h3>
<p>macOS ships with <code>python3</code>, and the plain <code>python</code> command often doesn't exist, so you may see <code>zsh: command not found: python</code>. Use <code>python3</code> instead, or activate the venv: <strong>inside an active venv, <code>python</code> works too</strong>, because activation adds it. So if <code>python agent.py</code> fails with &ldquo;command not found&rdquo;, either run <code>python3 agent.py</code> or activate the venv first.</p>
<div class="cmd-group"><div class="cmd-label">macOS / Linux</div><div class="code cmdrow" data-mode="free"><pre><code>python3 agent.py</code></pre><button class="copy" type="button" aria-label="Copy command: python3 agent.py">Copy</button></div></div>

<h3 id="ts-pip">pip installs into a different Python</h3>
<p><strong>Cause:</strong> Plain <code>pip</code> can belong to a different Python installation than the one you run your script with (for example Homebrew Python vs. the system Python, or a venv that isn't active). Then <code>pip install openai</code> reports success, but your script still says <code>No module named 'openai'</code>.</p>
<p><strong>Fix:</strong> Run pip <em>through</em> the Python you use, so the package lands in that Python:</p>
<div class="cmd-group"><div class="cmd-label">macOS / Linux</div><div class="code cmdrow" data-mode="free"><pre><code>python3 -m pip install openai</code></pre><button class="copy" type="button" aria-label="Copy command: python3 -m pip install openai">Copy</button></div></div>
<p>With the venv active, <code>python -m pip install openai</code> is the safest form on every platform. You can confirm which pip is which with <code>python3 -m pip --version</code> and <code>pip --version</code>: the paths printed should point into your <code>.venv</code> folder.</p>

<h3 id="ts-more">Other problems</h3>
<table>
<thead><tr><th>You see</th><th>Likely cause and fix</th></tr></thead>
<tbody>
<tr><td><code>RateLimitError</code> / &ldquo;insufficient_quota&rdquo;</td><td>Your API account has no credit. Add some on the billing page. A ChatGPT subscription doesn't cover API use.</td></tr>
<tr><td><code>NotFoundError</code> / &ldquo;model does not exist&rdquo;</td><td>Your account can't use that model. Set <code>OPENAI_MODEL</code> to one you can.</td></tr>
<tr><td><code>AttributeError: ... has no attribute 'is_relative_to'</code></td><td>Your Python is very old. This tutorial needs 3.9 at the absolute minimum; we recommend 3.11 or newer.</td></tr>
<tr><td>PowerShell says running scripts is disabled</td><td>Run <code>Set-ExecutionPolicy -Scope CurrentUser RemoteSigned</code> once, then try activating again.</td></tr>
<tr><td><code>[API error] Connection error.</code></td><td>No internet, a proxy or firewall problem, or a wrong <code>OPENAI_BASE_URL</code>.</td></tr>
<tr><td>The agent keeps repeating itself</td><td>It will stop after <code>MAX_STEPS</code> steps. Rephrase your request more specifically, or try a stronger model.</td></tr>
<tr><td>The agent says &ldquo;the user declined&rdquo;</td><td>You answered something other than <code>y</code> at the prompt. That's by design.</td></tr>
</tbody></table>
</section>"""

# ------------------------------------------------------------------ page
TOC = [("intro", "", "Introduction"),
       ("ch1", "1", "Setup and the first call"), ("ch2", "2", "A chat loop"),
       ("ch3", "3", "The first tool: write_file"), ("ch4", "4", "The agent loop"),
       ("ch5", "5", "Reading and listing files"), ("ch6", "6", "Running programs"),
       ("ch7", "7", "Safety"), ("ch8", "8", "Polish"), ("ch9", "9", "Demo projects"),
       ("ch10", "10", "Next steps")]
APPX = [("appendix-a", "A", "Complete agent.py"), ("appendix-b", "B", "Files and testing"),
        ("appendix-c", "C", "Troubleshooting")]


def toc_items():
    li = "".join(f'<li><a href="#{i}"><span class="num">{n}</span><span>{t}</span></a></li>' for i, n, t in TOC)
    ap = "".join(f'<li><a href="#{i}"><span class="num">{n}</span><span>{t}</span></a></li>' for i, n, t in APPX)
    return li, ap


li, ap = toc_items()
SIDEBAR = (f'<nav class="toc" aria-label="Table of contents"><p class="brand">Build Your Own Coding Agent<small>in Python</small></p>'
           f'<ol>{li}</ol><p class="sep">Appendix</p><ol>{ap}</ol></nav>')
MOBILE = (f'<details class="toc-mobile"><summary>Contents</summary><ol>' +
          "".join(f'<li><a href="#{i}">{(n + ". ") if n else ""}{t}</a></li>' for i, n, t in TOC + APPX) + '</ol></details>')

DEMO = """you> Write a program that prints the first 10 square numbers, and run it.
  [tool] write_file(path=squares.py, content=for n in range(1, 11):\\n    print(n * n)\\n)
    Wrote 40 characters to squares.py
  [tool] run_python(path=squares.py)

  The agent wants to run squares.py:
  | for n in range(1, 11):
  |     print(n * n)

  Run it? [y/N] y
    exit_code: 0
    --- stdout ---
    1
    4
    9
    16

agent> Done! squares.py prints 1, 4, 9, ... 100."""

INTRO = f"""
<header class="hero" id="top">
<span class="eyebrow">Hands-on tutorial &middot; Python &middot; OpenAI API</span>
<h1>Build Your Own Coding Agent in Python</h1>
<p class="lede">In about {AGENT_LINES} lines of Python you'll build an AI assistant that writes programs to disk, runs them, reads its own errors, and fixes them. You'll write every line yourself, one small step at a time.</p>
<ul class="meta"><li>10 short chapters</li><li>Copy &amp; paste friendly</li><li>Python 3.11+</li><li>One dependency: <code>openai</code></li></ul>
</header>
<section id="intro">
<h2 style="margin-top:0"><span>What you'll build</span></h2>
<p>A terminal chatbot where you describe a program in plain English and the agent does the rest. It writes the file into a <code>workspace/</code> folder, runs it, looks at the output, and if something breaks, it edits the file and tries again. Here's the finished agent at work (your model's wording will vary):</p>
{term_block(DEMO, "Your finished agent")}
<p>Under the hood there is no magic: a language model, a <strong>loop</strong>, and a handful of small Python functions the model can ask for (<strong>tools</strong>). Once you've built it, you'll understand the core of how coding assistants like Cursor and Claude Code work.</p>
{flow([("Chat", "ch. 1&ndash;2", False), ("Tools", "write, read, list: ch. 3&amp;5", False), ("Loop", "repeat until done: ch. 4", True), ("Run", "execute &amp; read errors: ch. 6", False), ("Guardrails", "safety &amp; polish: ch. 7&ndash;8", False)], "The five pieces, and the chapters where you build them.")}
<h3 id="intro-need">What you need</h3>
<ul>
<li><strong>Python 3.11 or newer</strong> and a terminal (macOS, Linux, or Windows).</li>
<li><strong>An OpenAI API key</strong> with a little credit on it. No key? You can still follow along and test the tools with the <a href="#ch8-offline">no-key test</a> in Chapter 8.</li>
<li>Basic Python: functions, dictionaries, lists, and loops. You don't need any AI or machine-learning background.</li>
</ul>
<h3 id="intro-how">How to use this tutorial</h3>
<ul>
<li>Every code block has a <strong>Copy</strong> button and a filename label.</li>
<li>Each chapter builds on the last. Code blocks marked <span class="tag">new</span> or <span class="tag changed">changed</span> show what to add; a collapsed <em>complete agent.py</em> after each chapter lets you check your work or catch up. Green bars mark the new lines.</li>
<li>Look for <strong>tip</strong>, <strong>note</strong> and <strong>warning</strong> boxes. The warnings are about safety and are worth reading.</li>
<li>Gray terminal boxes show what you should see. Model wording will differ run to run; the structure is what matters.</li>
</ul>
{callout("warn", "Heads up: this agent runs code", "<p>The finished agent runs programs that an AI wrote, on your computer. We add several safeguards, including asking you before every run, but this is a learning project, not a security product. Read <a href=\"#ch7\">Chapter 7</a> before you give it real work.</p>")}
</section>
"""

CSS = read("tools/style.css")
JS = read("tools/app.js")
PAGE = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Build Your Own Coding Agent in Python</title>
<meta name="description" content="A hands-on tutorial: build a Python coding agent on the OpenAI API that writes files and runs them.">
<style>
{CSS}
</style>
</head>
<body>
{MOBILE}
<div class="layout">
{SIDEBAR}
<main><div class="prose">
{INTRO}
{"".join(chapters)}
{appendix_a}
{appendix_b}
{appendix_c}
<footer><p>Build Your Own Coding Agent in Python. All code in this tutorial is free to use and adapt.</p></footer>
</div></main>
</div>
<script>
{JS}
</script>
</body>
</html>
"""
PAGE = PAGE.replace("<table>", '<div class="tablewrap"><table>').replace("</table>", "</table></div>")
out = ROOT / "index.html"
out.write_text(PAGE, encoding="utf-8")
print(f"wrote {out} ({len(PAGE):,} bytes)")
