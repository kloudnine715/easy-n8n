"""auto-n8n CLI – generate and deploy n8n workflows with AI."""

from __future__ import annotations

import io
import json
import subprocess
import sys
from pathlib import Path
from typing import Optional

import typer
from rich.console import Console
from rich.panel import Panel
from rich.prompt import Confirm, Prompt
from rich.syntax import Syntax
from rich.table import Table

from auto_n8n.config import ENV_PATH, PROJECT_ROOT, Settings
from auto_n8n.generator import GenerationResult, generate_workflow
from auto_n8n.n8n_client import N8nClient

if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

TEMPLATES_DIR = PROJECT_ROOT / "templates"


def _friendly_error(exc: Exception) -> str:
    """Extract a concise error message from provider/http exceptions."""
    msg = str(exc)
    for prefix in ("AuthenticationError: ", "OpenAIException - "):
        if prefix in msg:
            msg = msg.split(prefix, 1)[-1]
    return msg.strip()


app = typer.Typer(
    name="auto-n8n",
    help="AI-powered n8n workflow generator CLI",
    add_completion=False,
)
console = Console(force_terminal=True)


def _settings() -> Settings:
    return Settings.load()


def _save_workflow(result: GenerationResult, output: Path) -> None:
    output.write_text(result.raw_json, encoding="utf-8")
    console.print(f"[green]Saved to {output}[/green]")


def _print_workflow(result: GenerationResult) -> None:
    syntax = Syntax(result.raw_json, "json", theme="monokai", line_numbers=True)
    console.print(Panel(syntax, title="Generated Workflow", border_style="cyan"))
    if result.retries:
        console.print(f"[yellow]Auto-fixed after {result.retries} retry(ies)[/yellow]")
    if result.errors:
        console.print("[red]Remaining validation warnings:[/red]")
        for e in result.errors:
            console.print(f"  [red]• {e}[/red]")


@app.command()
def generate(
    description: str = typer.Argument(..., help="Natural language workflow description"),
    output: Optional[str] = typer.Option(None, "-o", "--output", help="Output JSON file path"),
    model: Optional[str] = typer.Option(None, "-m", "--model", help="Override LLM model"),
) -> None:
    """Generate an n8n workflow JSON from a natural language description."""
    settings = _settings()
    console.print(f"[cyan]Generating workflow with {model or settings.llm_model}...[/cyan]")

    try:
        result = generate_workflow(description, settings, model=model)
    except Exception as exc:
        console.print(f"[red]LLM error: {_friendly_error(exc)}[/red]")
        raise typer.Exit(1)

    out_path = Path(output) if output else Path(f"{_slugify(result.workflow.get('name', 'workflow'))}.json")
    _save_workflow(result, out_path)
    _print_workflow(result)


@app.command()
def deploy(
    file: str = typer.Argument(..., help="Path to workflow JSON file"),
    activate: bool = typer.Option(False, "--activate", "-a", help="Activate after deploy"),
) -> None:
    """Deploy a workflow JSON file to the n8n instance."""
    settings = _settings()
    path = Path(file)
    if not path.exists():
        console.print(f"[red]File not found: {path}[/red]")
        raise typer.Exit(1)

    workflow = json.loads(path.read_text(encoding="utf-8"))
    client = N8nClient(settings)

    try:
        created = client.create_workflow(workflow)
    except Exception as exc:
        console.print(f"[red]Deploy failed: {exc}[/red]")
        raise typer.Exit(1)

    wf_id = created.get("id", "unknown")
    console.print(f"[green]Workflow created  →  id={wf_id}[/green]")

    if activate:
        try:
            client.activate_workflow(str(wf_id))
            console.print("[green]Workflow activated.[/green]")
        except Exception as exc:
            console.print(f"[yellow]Activation failed: {exc}[/yellow]")


@app.command()
def run(
    description: str = typer.Argument(..., help="Natural language workflow description"),
    model: Optional[str] = typer.Option(None, "-m", "--model", help="Override LLM model"),
    activate: bool = typer.Option(False, "--activate", "-a", help="Activate after deploy"),
) -> None:
    """Generate a workflow and deploy it to n8n in one step."""
    settings = _settings()
    console.print(f"[cyan]Generating workflow with {model or settings.llm_model}...[/cyan]")

    try:
        result = generate_workflow(description, settings, model=model)
    except Exception as exc:
        console.print(f"[red]LLM error: {_friendly_error(exc)}[/red]")
        raise typer.Exit(1)

    _print_workflow(result)

    if result.errors:
        console.print("[yellow]Deploying despite warnings...[/yellow]")

    client = N8nClient(settings)
    try:
        created = client.create_workflow(result.workflow)
    except Exception as exc:
        console.print(f"[red]Deploy failed: {exc}[/red]")
        out_path = Path(f"{_slugify(result.workflow.get('name', 'workflow'))}.json")
        _save_workflow(result, out_path)
        raise typer.Exit(1)

    wf_id = created.get("id", "unknown")
    console.print(f"[green]Workflow created  →  id={wf_id}[/green]")

    if activate:
        try:
            client.activate_workflow(str(wf_id))
            console.print("[green]Workflow activated.[/green]")
        except Exception as exc:
            console.print(f"[yellow]Activation failed: {exc}[/yellow]")


@app.command(name="list")
def list_workflows() -> None:
    """List all workflows on the connected n8n instance."""
    settings = _settings()
    client = N8nClient(settings)

    try:
        workflows = client.list_workflows()
    except Exception as exc:
        console.print(f"[red]Failed to connect to n8n: {_friendly_error(exc)}[/red]")
        console.print("[dim]Is n8n running? Check N8N_BASE_URL and N8N_API_KEY in .env[/dim]")
        raise typer.Exit(1)

    if not workflows:
        console.print("[yellow]No workflows found.[/yellow]")
        return

    table = Table(title="n8n Workflows")
    table.add_column("ID", style="cyan")
    table.add_column("Name", style="white")
    table.add_column("Active", style="green")
    table.add_column("Updated", style="dim")

    for wf in workflows:
        table.add_row(
            str(wf.get("id", "")),
            wf.get("name", ""),
            "Yes" if wf.get("active") else "No",
            wf.get("updatedAt", "")[:19],
        )
    console.print(table)


@app.command()
def setup() -> None:
    """Start the n8n Docker environment (docker compose up)."""
    compose_file = PROJECT_ROOT / "docker-compose.yml"
    if not compose_file.exists():
        console.print("[red]docker-compose.yml not found in project root.[/red]")
        raise typer.Exit(1)

    console.print("[cyan]Starting n8n via Docker Compose...[/cyan]")
    try:
        subprocess.run(
            ["docker", "compose", "-f", str(compose_file), "up", "-d"],
            check=True,
        )
    except FileNotFoundError:
        console.print("[red]Docker not found. Install Docker Desktop first.[/red]")
        raise typer.Exit(1)
    except subprocess.CalledProcessError as exc:
        console.print(f"[red]Docker Compose failed (exit {exc.returncode}).[/red]")
        raise typer.Exit(1)

    console.print("[green]n8n is starting at http://localhost:5678[/green]")
    console.print(
        "[dim]Create an API key at Settings → n8n API, then add it to .env as N8N_API_KEY.[/dim]"
    )


def _slugify(text: str) -> str:
    return "".join(c if c.isalnum() or c in "-_" else "_" for c in text).strip("_")[:60] or "workflow"


# ---------------------------------------------------------------------------
# init
# ---------------------------------------------------------------------------


@app.command()
def init() -> None:
    """Interactive setup wizard: configure .env and test n8n connection."""
    console.print(
        Panel(
            "[bold cyan]auto-n8n 초기 설정[/bold cyan]\n"
            "n8n 연결 정보와 LLM 설정을 입력합니다.",
            border_style="cyan",
        )
    )

    if ENV_PATH.exists() and not Confirm.ask(
        "[yellow].env 파일이 이미 존재합니다. 덮어쓸까요?[/yellow]", default=False
    ):
        console.print("[dim]기존 설정을 유지합니다.[/dim]")
    else:
        n8n_url = Prompt.ask(
            "n8n URL", default="https://n8n.corp.nwz.cloud"
        )
        n8n_key = Prompt.ask("n8n API Key", default="")
        llm_model = Prompt.ask("LLM 모델", default="gpt-5.2")
        api_key = Prompt.ask("OpenAI/Gateway API Key", default="")
        api_base = Prompt.ask(
            "API Base URL (AI Gateway)",
            default="https://ai-gateway.neowiz.com/v1",
        )

        env_content = (
            "# auto-n8n Configuration\n"
            f"LLM_MODEL={llm_model}\n"
            f"OPENAI_API_KEY={api_key}\n"
            f"OPENAI_API_BASE={api_base}\n"
            "GEMINI_API_KEY=\n"
            "ANTHROPIC_API_KEY=\n"
            "GCP_PROJECT_ID=\n"
            "GCP_LOCATION=us-central1\n"
            f"N8N_BASE_URL={n8n_url}\n"
            f"N8N_API_KEY={n8n_key}\n"
        )
        ENV_PATH.write_text(env_content, encoding="utf-8")
        console.print("[green].env 파일 생성 완료[/green]")

    console.print("\n[cyan]n8n 연결 테스트 중...[/cyan]")
    settings = Settings.load()
    client = N8nClient(settings)

    if client.health_check():
        console.print("[green]n8n 연결 성공![/green]")
        try:
            workflows = client.list_workflows()
            console.print(f"[dim]현재 워크플로우 {len(workflows)}개 등록됨[/dim]")
        except Exception:
            pass
    else:
        console.print(
            "[yellow]n8n에 연결할 수 없습니다. "
            ".env의 N8N_BASE_URL과 N8N_API_KEY를 확인하세요.[/yellow]"
        )

    console.print(
        "\n[green]설정 완료![/green] 아래 명령어로 시작하세요:\n"
        '  [bold]auto-n8n generate "매일 아침 뉴스 요약 메일 보내기"[/bold]'
    )


# ---------------------------------------------------------------------------
# templates / from-template
# ---------------------------------------------------------------------------


def _load_template_meta(template_dir: Path) -> dict | None:
    """Load template.json, applying default param values to make it valid JSON."""
    meta_file = template_dir / "template.json"
    if not meta_file.exists():
        return None
    try:
        raw = meta_file.read_text(encoding="utf-8")
        # Templates may contain {{KEY}} placeholders that break JSON parsing.
        # Extract params first via regex, apply defaults, then parse.
        import re

        for m in re.finditer(r'"key"\s*:\s*"([^"]+)".*?"default"\s*:\s*"([^"]*)"', raw):
            key, default = m.group(1), m.group(2)
            raw = raw.replace(f"{{{{{key}}}}}", default)
        return json.loads(raw)
    except (json.JSONDecodeError, OSError):
        return None


@app.command()
def templates() -> None:
    """List available workflow templates."""
    if not TEMPLATES_DIR.exists():
        console.print("[yellow]templates/ 디렉토리가 없습니다.[/yellow]")
        raise typer.Exit(1)

    dirs = sorted(
        d for d in TEMPLATES_DIR.iterdir() if d.is_dir() and (d / "template.json").exists()
    )
    if not dirs:
        console.print("[yellow]사용 가능한 템플릿이 없습니다.[/yellow]")
        return

    table = Table(title="사용 가능한 워크플로우 템플릿")
    table.add_column("이름", style="cyan", no_wrap=True)
    table.add_column("설명", style="white")
    table.add_column("노드 수", style="dim", justify="right")

    for d in dirs:
        meta = _load_template_meta(d)
        if meta:
            workflow = meta.get("workflow", {})
            node_count = len(workflow.get("nodes", []))
            table.add_row(d.name, meta.get("description", ""), str(node_count))

    console.print(table)
    console.print(
        "\n[dim]사용법: auto-n8n from-template <이름>[/dim]"
    )


@app.command(name="from-template")
def from_template(
    name: str = typer.Argument(..., help="Template name (directory name under templates/)"),
    output: Optional[str] = typer.Option(None, "-o", "--output", help="Output JSON file path"),
    deploy_flag: bool = typer.Option(False, "--deploy", "-d", help="Deploy to n8n after creation"),
    activate: bool = typer.Option(False, "--activate", "-a", help="Activate after deploy"),
) -> None:
    """Create a workflow from a template."""
    template_dir = TEMPLATES_DIR / name
    if not template_dir.exists():
        console.print(f"[red]템플릿을 찾을 수 없습니다: {name}[/red]")
        console.print("[dim]auto-n8n templates 로 목록을 확인하세요.[/dim]")
        raise typer.Exit(1)

    meta_file = template_dir / "template.json"
    try:
        raw_text = meta_file.read_text(encoding="utf-8")
    except OSError:
        console.print(f"[red]잘못된 템플릿입니다: {name}/template.json[/red]")
        raise typer.Exit(1)

    # Extract params from raw text before JSON parsing
    import re

    params: list[dict] = []
    for m in re.finditer(
        r'\{"key"\s*:\s*"([^"]+)"\s*,\s*"label"\s*:\s*"([^"]+)"\s*,\s*"default"\s*:\s*"([^"]*)"\}',
        raw_text,
    ):
        params.append({"key": m.group(1), "label": m.group(2), "default": m.group(3)})

    if params:
        # Load meta with defaults to get description
        meta = _load_template_meta(template_dir)
        desc = meta.get("description", name) if meta else name
        console.print(
            Panel(
                f"[bold cyan]{desc}[/bold cyan]\n"
                "커스터마이징할 값을 입력하세요. (Enter = 기본값)",
                border_style="cyan",
            )
        )
        for p in params:
            value = Prompt.ask(
                p.get("label", p["key"]),
                default=p.get("default", ""),
            )
            raw_text = raw_text.replace(f"{{{{{p['key']}}}}}", value)

    try:
        full = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        console.print(f"[red]템플릿 JSON 파싱 오류: {exc}[/red]")
        raise typer.Exit(1)

    if "workflow" not in full:
        console.print(f"[red]잘못된 템플릿입니다: {name}/template.json[/red]")
        raise typer.Exit(1)

    workflow = full["workflow"]

    out_path = Path(output) if output else Path(f"{name}.json")
    out_path.write_text(
        json.dumps(workflow, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    console.print(f"[green]워크플로우 저장: {out_path}[/green]")

    if deploy_flag:
        settings = _settings()
        client = N8nClient(settings)
        try:
            created = client.create_workflow(workflow)
            wf_id = created.get("id", "unknown")
            console.print(f"[green]배포 완료  →  id={wf_id}[/green]")
            if activate:
                client.activate_workflow(str(wf_id))
                console.print("[green]워크플로우 활성화됨[/green]")
        except Exception as exc:
            console.print(f"[red]배포 실패: {exc}[/red]")


# ---------------------------------------------------------------------------
# chat – interactive conversation mode
# ---------------------------------------------------------------------------


@app.command()
def chat(
    model: Optional[str] = typer.Option(None, "-m", "--model", help="Override LLM model"),
) -> None:
    """Interactive mode: describe a workflow in conversation, refine, then deploy."""
    settings = _settings()
    console.print(
        Panel(
            "[bold cyan]auto-n8n 대화 모드[/bold cyan]\n"
            "원하는 워크플로우를 자연어로 설명하세요.\n"
            "[dim]명령어: /deploy (배포) | /save (저장) | /quit (종료)[/dim]",
            border_style="cyan",
        )
    )

    last_result: GenerationResult | None = None

    while True:
        try:
            user_input = Prompt.ask("\n[bold cyan]설명[/bold cyan]")
        except (KeyboardInterrupt, EOFError):
            console.print("\n[dim]종료합니다.[/dim]")
            break

        user_input = user_input.strip()
        if not user_input:
            continue

        if user_input.lower() in ("/quit", "/exit", "/q"):
            console.print("[dim]종료합니다.[/dim]")
            break

        if user_input.lower() in ("/deploy", "/d"):
            if last_result is None:
                console.print("[yellow]배포할 워크플로우가 없습니다. 먼저 설명을 입력하세요.[/yellow]")
                continue
            client = N8nClient(settings)
            try:
                created = client.create_workflow(last_result.workflow)
                wf_id = created.get("id", "unknown")
                console.print(f"[green]배포 완료  →  id={wf_id}[/green]")
                if Confirm.ask("활성화할까요?", default=True):
                    client.activate_workflow(str(wf_id))
                    console.print("[green]활성화됨[/green]")
            except Exception as exc:
                console.print(f"[red]배포 실패: {_friendly_error(exc)}[/red]")
            continue

        if user_input.lower() in ("/save", "/s"):
            if last_result is None:
                console.print("[yellow]저장할 워크플로우가 없습니다.[/yellow]")
                continue
            filename = Prompt.ask("파일명", default=f"{_slugify(last_result.workflow.get('name', 'workflow'))}.json")
            path = Path(filename)
            _save_workflow(last_result, path)
            continue

        console.print(f"[cyan]생성 중... ({model or settings.llm_model})[/cyan]")
        try:
            last_result = generate_workflow(user_input, settings, model=model)
            _print_workflow(last_result)
            console.print(
                "\n[dim]명령어: /deploy (배포) | /save (저장) | 수정사항을 입력하면 재생성[/dim]"
            )
        except Exception as exc:
            console.print(f"[red]생성 실패: {_friendly_error(exc)}[/red]")
            last_result = None
