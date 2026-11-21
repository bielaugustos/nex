import json
import urllib.request
import urllib.error
from pathlib import Path


OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "qwen2.5:3b"  # Troque para "gemma2:2b" ou "qwen2.5:1.5b" se preferir

INPUT_FILE = "top_1000000_en_words.json"
OUTPUT_FILE = "top_1000000_en_words_pt.txt"
CHECKPOINT_FILE = "progresso_traducao_ollama.json"

BATCH_SIZE = 30
SAVE_EVERY = 600


def load_words(path: str) -> list[str]:
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        raise ValueError("O JSON de entrada precisa ser uma lista de palavras.")
    return [str(w).strip() for w in data if str(w).strip()]


def load_checkpoint(path: str) -> dict[str, str]:
    p = Path(path)
    if p.exists():
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}


def save_checkpoint(path: str, translated_map: dict[str, str]) -> None:
    tmp_path = f"{path}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(translated_map, f, ensure_ascii=False, indent=2)
    Path(tmp_path).replace(path)


def clean_translation(raw_pt: str, fallback_word: str) -> str:
    text = (raw_pt or fallback_word).strip().lower()
    for sep in ["/", ",", ";"]:
        if sep in text:
            text = text.split(sep, 1)[0].strip()
    text = text.rstrip(".")
    return " ".join(text.split())


def save_final_output(
    input_words: list[str],
    translated_map: dict[str, str],
    output_path: str,
) -> None:
    lines = []
    for word in input_words:
        pt = clean_translation(translated_map.get(word, word), word)
        lines.append(f"{word} - {pt}")

    tmp_path = f"{output_path}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    Path(tmp_path).replace(output_path)


def check_ollama_running() -> None:
    try:
        req = urllib.request.Request("http://localhost:11434/api/tags", method="GET")
        with urllib.request.urlopen(req, timeout=5) as resp:
            if resp.status != 200:
                raise RuntimeError("Ollama respondeu com erro.")
    except Exception as exc:
        raise RuntimeError(
            "Não foi possível conectar ao Ollama em http://localhost:11434. "
            "Abra o app Ollama ou rode 'ollama serve' no terminal."
        ) from exc


def translate_batch_ollama(batch: list[str]) -> dict[str, str]:
    prompt = (
        "Return ONLY a JSON array of strings with the single most common Portuguese "
        "translation for each English word in exact order (lowercase, no slashes, no notes).\n\n"
        f"{json.dumps(batch, ensure_ascii=False)}"
    )

    payload = json.dumps({
        "model": MODEL_NAME,
        "prompt": prompt,
        "format": "json",
        "stream": False,
        "keep_alive": -1,
        "options": {
            "temperature": 0.0,
            "num_ctx": 2048,
            "num_predict": 250,
            "num_thread": 4,
        },
    }).encode("utf-8")

    req = urllib.request.Request(
        OLLAMA_URL,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=120) as resp:
        body = json.loads(resp.read().decode("utf-8"))
        raw_response = body.get("response", "{}")
        parsed = json.loads(raw_response)

    raw_list = parsed if isinstance(parsed, list) else (
        next((value for value in parsed.values() if isinstance(value, list)), [])
        if isinstance(parsed, dict)
        else []
    )
    result: dict[str, str] = {}
    for idx, word in enumerate(batch):
        val = raw_list[idx] if idx < len(raw_list) else word
        result[word] = str(val).strip() if val else word
    return result


def main() -> None:
    check_ollama_running()
    words = load_words(INPUT_FILE)
    translated_map = load_checkpoint(CHECKPOINT_FILE)

    pending = [w for w in words if w not in translated_map]
    total_words = len(words)
    print(f"Total: {total_words} | Já traduzidas: {len(translated_map)} | Pendentes: {len(pending)}")

    if not pending:
        save_final_output(words, translated_map, OUTPUT_FILE)
        print(f"Concluído! Arquivo final salvo em '{OUTPUT_FILE}'.")
        return

    processed_since_save = 0

    try:
        for start in range(0, len(pending), BATCH_SIZE):
            batch = pending[start : start + BATCH_SIZE]
            try:
                batch_translations = translate_batch_ollama(batch)
            except Exception as exc:
                print(f"\n[Aviso] Falha no lote ({exc}). Mantendo palavras originais neste lote.")
                batch_translations = {w: w for w in batch}

            translated_map.update(batch_translations)
            processed_since_save += len(batch)

            done = len(translated_map)
            pct = (done / total_words) * 100
            print(f"\rProgresso: {done}/{total_words} ({pct:.2f}%)", end="", flush=True)

            if processed_since_save >= SAVE_EVERY:
                save_checkpoint(CHECKPOINT_FILE, translated_map)
                processed_since_save = 0

    except KeyboardInterrupt:
        print("\n[Interrompido] Salvando progresso antes de sair...")
        save_checkpoint(CHECKPOINT_FILE, translated_map)
        save_final_output(words, translated_map, OUTPUT_FILE)
        print("Progresso salvo. Rode novamente para continuar.")
        return

    save_checkpoint(CHECKPOINT_FILE, translated_map)
    save_final_output(words, translated_map, OUTPUT_FILE)
    print(f"\nTradução concluída! Resultado em '{OUTPUT_FILE}'.")


if __name__ == "__main__":
    main()