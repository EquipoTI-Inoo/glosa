import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));

import { PATCH as patchChat, POST as postChat } from "../src/app/api/chat/route";
import { DEMO_FIRM_ID, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { jsonRequest, loginAs } from "./helpers/http";

const elena = { firmId: DEMO_FIRM_ID, userId: "usr-elena", privileged: true };

describe("A2/A3 · persistencia del chat", () => {
  beforeEach(() => {
    resetMemoryStore();
    jar.clear();
    vi.stubEnv("LLM_PROVIDER", "mock");
  });

  it("guarda el mensaje del usuario y el de Alexia y devuelve sus ids", async () => {
    await loginAs(jar, "usr-mateo");
    const response = await postChat(
      jsonRequest("/api/chat", "POST", {
        message: "Resume el expediente de desalojo",
        matterId: "mat-0064",
        conversationId: "conv-prueba",
        mode: "execute",
      }),
    );
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.userMessageId).toMatch(/^msg-/);
    expect(data.assistantMessageId).toMatch(/^msg-/);

    const thread = await memoryStore.getThread({ firmId: DEMO_FIRM_ID, userId: "usr-mateo", privileged: false }, "conv-prueba");
    expect(thread?.messages.map((item) => item.id)).toEqual([data.userMessageId, data.assistantMessageId]);
    expect(thread?.messages[0].role).toBe("user");
    expect(thread?.title).toBe("Resume el expediente de desalojo");
  });

  it("no borra mensajes anteriores ni sobrescribe el título del hilo", async () => {
    await loginAs(jar, "usr-mateo");
    const send = (message: string) =>
      postChat(jsonRequest("/api/chat", "POST", { message, conversationId: "conv-largo", mode: "execute" }));
    await send("Primera consulta del hilo");
    await send("Segunda consulta");
    await send("Tercera consulta");
    const thread = await memoryStore.getThread({ firmId: DEMO_FIRM_ID, userId: "usr-mateo", privileged: false }, "conv-largo");
    expect(thread?.messages).toHaveLength(6);
    expect(thread?.title).toBe("Primera consulta del hilo");
  });

  it("el PATCH con el id devuelto edita el borrador sin cambiar rol ni fecha", async () => {
    await loginAs(jar, "usr-mateo");
    const data = await (
      await postChat(jsonRequest("/api/chat", "POST", { message: "Redacta una carta", conversationId: "conv-edit", mode: "execute" }))
    ).json();
    const before = await memoryStore.getThread({ firmId: DEMO_FIRM_ID, userId: "usr-mateo", privileged: false }, "conv-edit");
    const original = before!.messages.find((item) => item.id === data.assistantMessageId)!;

    const patch = await patchChat(
      jsonRequest("/api/chat", "PATCH", {
        conversationId: "conv-edit",
        messageId: data.assistantMessageId,
        content: "Borrador editado por el abogado",
      }),
    );
    expect(patch.status).toBe(200);
    const after = await memoryStore.getThread({ firmId: DEMO_FIRM_ID, userId: "usr-mateo", privileged: false }, "conv-edit");
    const edited = after!.messages.find((item) => item.id === data.assistantMessageId)!;
    expect(edited.content).toBe("Borrador editado por el abogado");
    expect(edited.role).toBe("assistant");
    expect(edited.createdAt).toBe(original.createdAt);
    expect(edited.citations).toEqual(original.citations);

    const unknown = await patchChat(
      jsonRequest("/api/chat", "PATCH", { conversationId: "conv-edit", messageId: "msg-local-123", content: "x" }),
    );
    expect(unknown.status).toBe(404);
  });

  it("otro abogado no puede escribir ni editar el hilo ajeno; el socio sí puede leerlo", async () => {
    await loginAs(jar, "usr-mateo");
    const data = await (
      await postChat(jsonRequest("/api/chat", "POST", { message: "Consulta privada", conversationId: "conv-mateo", mode: "execute" }))
    ).json();

    await loginAs(jar, "usr-lucia");
    const hijack = await postChat(
      jsonRequest("/api/chat", "POST", { message: "Intrusión", conversationId: "conv-mateo", mode: "execute" }),
    );
    expect(hijack.status).toBe(404);
    const edit = await patchChat(
      jsonRequest("/api/chat", "PATCH", { conversationId: "conv-mateo", messageId: data.assistantMessageId, content: "x" }),
    );
    expect(edit.status).toBe(404);

    const asPartner = await memoryStore.getThread(elena, "conv-mateo");
    expect(asPartner?.messages).toHaveLength(2);
    const asLucia = await memoryStore.listThreads({ firmId: DEMO_FIRM_ID, userId: "usr-lucia", privileged: false });
    expect(asLucia.some((item) => item.id === "conv-mateo")).toBe(false);
  });

  it("un caso de otro estudio o inexistente no se vincula al hilo", async () => {
    await loginAs(jar, "usr-mateo");
    const response = await postChat(
      jsonRequest("/api/chat", "POST", { message: "Hola", matterId: "mat-no-existe", conversationId: "conv-x", mode: "execute" }),
    );
    expect(response.status).toBe(200);
    const thread = await memoryStore.getThread({ firmId: DEMO_FIRM_ID, userId: "usr-mateo", privileged: false }, "conv-x");
    expect(thread?.matterId).toBe("");
  });
});
