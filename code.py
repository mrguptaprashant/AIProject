import os
import sys

try:
    import google.generativeai as genai
except ImportError:
    sys.stderr.write(
        "Missing dependency: google-generativeai. Install with: pip install google-generativeai\n"
    )
    raise


def main() -> None:
    """Minimal starter to call Gemini 2.5 Flash using an API key from env."""
    api_key = os.environ.get("GOOGLE_API_KEY")
    if not api_key:
        sys.stderr.write(
            "GOOGLE_API_KEY environment variable is not set.\n"
            "Set it and rerun. Example (PowerShell):\n"
            "$Env:GOOGLE_API_KEY = 'your_key_here'\n"
        )
        sys.exit(1)

    # Configure the client
    genai.configure(api_key=api_key)

    # Model name for Gemini 2.5 Flash. If you have access to a specific variant, update here.
    model_name = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
    model = genai.GenerativeModel(model_name)

    prompt = "Summarize why large language models are useful in 2 sentences."

    # Simple one-shot request
    response = model.generate_content(prompt)
    print("\n=== Non-streamed response ===\n")
    print(response.text.strip())

    # Streaming example
    print("\n=== Streaming response ===\n")
    stream = model.generate_content(prompt + " Include one concrete example.", stream=True)
    for chunk in stream:
        if chunk.text:
            print(chunk.text, end="", flush=True)
    print()


if __name__ == "__main__":
    main()


