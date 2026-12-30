import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConfigPanel } from "@/components/lab/config-panel";
import { EventConsole } from "@/components/lab/event-console";
import { SourcePicker } from "@/components/lab/source-picker";
import { CopyButton } from "@/components/ui/copy-button";
import { DEFAULT_PLAYER_CONFIG } from "@/lib/player/config";
import { DEMO_SOURCE } from "@/lib/player/sources";
import type { MediaSourceInfo, PlayerLogEntry } from "@/lib/player/types";

const LOGS: PlayerLogEntry[] = [
  { id: 1, time: 1000, level: "info", name: "Carga", detail: "Cargando señal" },
  { id: 2, time: 2000, level: "warn", name: "Aviso", detail: "Reintento agotado" },
  { id: 3, time: 3000, level: "error", name: "Fallo", detail: "Error fatal" },
];

describe("ConfigPanel", () => {
  it("arranca sincronizado y aplica cambios válidos", () => {
    const onApply = vi.fn();
    render(<ConfigPanel applied={DEFAULT_PLAYER_CONFIG} hasSource={false} onApply={onApply} />);

    expect(screen.getByText("Sincronizado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Aplicar ajustes/i })).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Búfer máximo/i), { target: { value: "45" } });
    expect(screen.getByText("Sin aplicar")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Aplicar ajustes/i })).toBeEnabled();

    fireEvent.click(screen.getByLabelText(/Limitar calidad al tamaño/i));
    fireEvent.click(screen.getByRole("button", { name: /Aplicar ajustes/i }));

    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({ maxBufferLength: 45, capLevelToPlayerSize: true }),
    );
    expect(screen.getByText(/Configuración guardada/i)).toBeInTheDocument();
  });

  it("valida rangos y relaciones antes de aplicar", () => {
    const onApply = vi.fn();
    render(<ConfigPanel applied={DEFAULT_PLAYER_CONFIG} hasSource onApply={onApply} />);

    const maxBuffer = screen.getByLabelText(/Búfer máximo/i);
    fireEvent.change(maxBuffer, { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: /Aplicar y recargar/i }));
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByText(/al menos 10 s/i)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/Revisa los campos/i);

    fireEvent.change(maxBuffer, { target: { value: "30" } });
    fireEvent.change(screen.getByLabelText("Latencia objetivo"), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Latencia máxima"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: /Aplicar y recargar/i }));
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByText(/debe ser mayor que el objetivo/i)).toBeInTheDocument();
  });

  it("permite búfer de retroceso sin límite o numérico", () => {
    const onApply = vi.fn();
    render(<ConfigPanel applied={DEFAULT_PLAYER_CONFIG} hasSource={false} onApply={onApply} />);
    const backBuffer = screen.getByLabelText(/Búfer de retroceso/i) as HTMLInputElement;
    expect(backBuffer).toBeDisabled();
    expect(screen.getByLabelText(/Sin límite/i)).toBeChecked();

    fireEvent.click(screen.getByLabelText(/Sin límite/i));
    expect(backBuffer).toBeEnabled();
    fireEvent.change(backBuffer, { target: { value: "45" } });
    fireEvent.click(screen.getByRole("button", { name: /Aplicar ajustes/i }));
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ backBufferLength: 45 }));
  });

  it("restablece los valores por defecto", () => {
    const onApply = vi.fn();
    const custom = { ...DEFAULT_PLAYER_CONFIG, maxBufferLength: 60, enableWorker: false };
    render(<ConfigPanel applied={custom} hasSource onApply={onApply} />);
    expect(screen.getByLabelText(/Búfer máximo/i)).toHaveValue(60);
    fireEvent.click(screen.getByRole("button", { name: /Restablecer/i }));
    expect(onApply).toHaveBeenCalledWith(DEFAULT_PLAYER_CONFIG);
    expect(screen.getByText(/Ajustes restablecidos/i)).toBeInTheDocument();
  });
});

describe("SourcePicker", () => {
  it("selecciona fuentes del catálogo y muestra la activa", () => {
    const onSelectCatalog = vi.fn();
    render(
      <SourcePicker
        selectedSource={DEMO_SOURCE}
        loadedSourceId={DEMO_SOURCE.id}
        onSelectCatalog={onSelectCatalog}
        onLoadCustom={vi.fn()}
      />,
    );

    expect(screen.getByText("En reproductor")).toBeInTheDocument();
    const radio = screen.getByRole("radio", { name: /Mux · Tears of Steel/i });
    fireEvent.click(radio);
    expect(onSelectCatalog).toHaveBeenCalledWith(expect.objectContaining({ id: "mux-tos" }));
    expect(screen.getAllByRole("radio")).toHaveLength(5);
  });

  it("valida la URL propia antes de cargarla", () => {
    const onLoadCustom = vi.fn();
    render(
      <SourcePicker
        selectedSource={DEMO_SOURCE}
        loadedSourceId={DEMO_SOURCE.id}
        onSelectCatalog={vi.fn()}
        onLoadCustom={onLoadCustom}
      />,
    );
    const input = screen.getByLabelText(/URL del manifiesto/i);
    const submit = screen.getByRole("button", { name: /Cargar URL/i });

    fireEvent.click(submit);
    expect(screen.getByRole("alert")).toHaveTextContent(/Escribe una URL/i);
    expect(onLoadCustom).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "ftp://example.com/master.m3u8" } });
    fireEvent.click(submit);
    expect(screen.getByRole("alert")).toHaveTextContent(/Solo se admiten URLs/i);

    fireEvent.change(input, { target: { value: "https://user:pass@example.com/master.m3u8" } });
    fireEvent.click(submit);
    expect(screen.getByRole("alert")).toHaveTextContent(/usuario ni contraseña/i);

    fireEvent.change(input, {
      target: { value: "https://cdn.example.com/live/master.m3u8?token=abc" },
    });
    fireEvent.click(submit);
    expect(onLoadCustom).toHaveBeenCalledTimes(1);
    expect(onLoadCustom).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "custom-url",
        origin: "custom",
        url: "https://cdn.example.com/live/master.m3u8?token=abc",
        title: "cdn.example.com · master.m3u8",
      }),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("indica cuando la URL personalizada está cargada", () => {
    const custom: MediaSourceInfo = {
      id: "custom-url",
      title: "cdn.example.com · master.m3u8",
      description: "x",
      url: "https://cdn.example.com/master.m3u8",
      kind: "vod",
      origin: "custom",
      badge: "URL propia",
      details: [],
    };
    render(
      <SourcePicker
        selectedSource={custom}
        loadedSourceId="custom-url"
        onSelectCatalog={vi.fn()}
        onLoadCustom={vi.fn()}
      />,
    );
    expect(screen.getByText(/URL personalizada cargada/i)).toBeInTheDocument();
    for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
  });
});

describe("EventConsole", () => {
  it("filtra, ordena, pausa y limpia eventos", () => {
    const onClear = vi.fn();
    const { rerender } = render(<EventConsole logs={LOGS} onClear={onClear} />);

    const list = screen.getByRole("region", { name: /Registro de eventos/i });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("Fallo");

    fireEvent.change(screen.getByLabelText("Filtrar"), { target: { value: "warnings" } });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).queryByText("Carga")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Filtrar"), { target: { value: "errors" } });
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /Pausar/i }));
    expect(screen.getByText(/Consola pausada/i)).toBeInTheDocument();
    const extra: PlayerLogEntry = {
      id: 4,
      time: 4000,
      level: "error",
      name: "Nuevo",
      detail: "Mientras tanto",
    };
    rerender(<EventConsole logs={[...LOGS, extra]} onClear={onClear} />);
    expect(within(list).queryByText("Nuevo")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reanudar/i }));
    expect(within(list).getByText("Nuevo")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Limpiar/i }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("muestra un estado vacío útil", () => {
    render(<EventConsole logs={[]} onClear={vi.fn()} />);
    expect(screen.getByText(/Sin eventos todavía/i)).toBeInTheDocument();
  });
});

describe("CopyButton", () => {
  beforeEach(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  it("copia el texto y muestra confirmación", async () => {
    render(<CopyButton text="hola mundo" />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }));
    await waitFor(() => expect(screen.getByText("Copiado")).toBeInTheDocument());
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("hola mundo");
  });

  it("informa del error si el portapapeles falla", async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValueOnce(new Error("sin permiso"));
    render(<CopyButton text="hola" />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }));
    await waitFor(() => expect(screen.getByText("No se pudo copiar")).toBeInTheDocument());
  });
});
