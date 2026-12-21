# Add this function next to read_file() in agent.py ...
def search_replace(path, old, new):
    full_path = existing_file(path)
    text = full_path.read_text(encoding="utf-8")
    count = text.count(old)
    if count != 1:
        raise ValueError(f"'old' must match exactly once, but it matched {count} times")
    full_path.write_text(text.replace(old, new), encoding="utf-8")
    return f"Edited {path}"


# ... then register it in TOOLS and TOOL_FUNCTIONS:
#
#     tool_spec(
#         "search_replace",
#         "Replace one exact piece of text in a file. 'old' must appear exactly once.",
#         path="Relative file path.",
#         old="The exact text to replace.",
#         new="The replacement text.",
#     ),
#
#     "search_replace": search_replace,
