import { afterAll, beforeAll, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { io } from "socket.io-client";
import { prisma } from "../src/config/prisma.js";

const base = process.env.CHAT_TEST_URL;
if (!base || !["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname)
    || !new URL(process.env.DATABASE_URL).pathname.startsWith("/enlace_audit_")) {
    throw new Error("Usa CHAT_TEST_URL y una base de datos local aislada con prefijo enlace_audit_.");
}

const key = randomUUID().slice(0, 8);
const password = "Audit-" + key;
const sockets = [];
let ana;
let luis;
let guest;

async function request(path, { token, method = "GET", body } = {}) {
    const headers = {};
    if (token) headers.authorization = "Bearer " + token;
    if (body !== undefined) headers["content-type"] = "application/json";
    const response = await fetch(base + "/api" + path, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, data: await response.json() };
}

async function register(name) {
    const email = name.toLowerCase() + "." + key + "@example.com";
    const response = await request("/auth/register", {
        method: "POST", body: { name, email, password },
    });
    expect(response.status).toBe(201);
    return response.data;
}

function once(socket, event) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            socket.off(event, listener);
            reject(new Error("No llegó " + event));
        }, 3000);
        function listener(data) {
            clearTimeout(timer);
            resolve(data);
        }
        socket.once(event, listener);
    });
}

async function connect(token) {
    const socket = io(base, { auth: { token }, autoConnect: false, reconnection: false, forceNew: true });
    sockets.push(socket);
    const ready = once(socket, "connect");
    socket.connect();
    await ready;
    return socket;
}

async function startChat(owner, person, title) {
    return request("/conversations", {
        token: owner.token, method: "POST", body: { memberIds: [person.user.id], title },
    });
}

beforeAll(async () => {
    expect((await request("/health")).data).toEqual({ status: "ok" });
    [ana, luis, guest] = await Promise.all(["Ana", "Luis", "Visitante"].map(register));
});

afterAll(async () => {
    for (const socket of sockets) socket.disconnect();
    await prisma.$disconnect();
});

test("registro, correo retrocompatible, credenciales inválidas y acceso protegido", async () => {
    const loggedIn = await request("/auth/login", {
        method: "POST", body: { email: ana.user.email.toUpperCase(), password },
    });
    expect(loggedIn.status).toBe(200);
    expect(loggedIn.data.user).toEqual(ana.user);
    expect(loggedIn.data.user.password).toBeUndefined();

    const invalid = await request("/auth/login", {
        method: "POST", body: { email: ana.user.email, password: "incorrecta" },
    });
    expect(invalid.status).toBe(401);
    const short = await request("/auth/register", {
        method: "POST", body: { name: "Nueva", email: "short." + key + "@example.com", password: "12345" },
    });
    expect(short.status).toBe(400);
    const duplicate = await request("/auth/register", {
        method: "POST", body: { name: "Ana", email: ana.user.email, password },
    });
    expect(duplicate.status).toBe(409);
    expect((await request("/conversations")).status).toBe(401);
    const tooLarge = await request("/auth/login", {
        method: "POST", body: { email: ana.user.email, password: "a".repeat(110000) },
    });
    expect(tooLarge.status).toBe(413);
});

test("directorio encuentra por nombre y correo personas fuera del primer grupo", async () => {
    const prefix = "person" + key;
    await prisma.user.createMany({
        data: Array.from({ length: 52 }, (_, index) => ({
            name: "A Auditoría " + index, email: prefix + index + "@example.com", password: "fixture",
        })),
    });
    const hiddenEmail = "outside." + key + "@example.com";
    const user = await prisma.user.create({
        data: { name: "Zeta " + key, email: hiddenEmail, password: "fixture" },
        select: { id: true },
    });
    const directory = await request("/users", { token: ana.token });
    expect(directory.data.users).toHaveLength(50);
    expect(directory.data.users.some(person => person.id === user.id)).toBe(false);
    for (const value of [hiddenEmail.toUpperCase(), "Zeta " + key]) {
        const found = await request("/users?q=" + encodeURIComponent(value), { token: ana.token });
        expect(found.status).toBe(200);
        expect(found.data.users).toHaveLength(1);
        expect(found.data.users[0]).toMatchObject({ id: user.id, email: hiddenEmail });
        expect(found.data.users[0].password).toBeUndefined();
    }
    const self = await request("/users?q=" + encodeURIComponent(ana.user.email), { token: ana.token });
    expect(self.data.users).toHaveLength(0);
});

test("la creación concurrente devuelve el mismo chat directo y conserva chats titulados", async () => {
    const results = await Promise.all([
        startChat(ana, luis),
        startChat(luis, ana),
        startChat(ana, luis),
    ]);
    expect(results.map(result => result.status)).toEqual([201, 201, 201]);
    expect(new Set(results.map(result => result.data.conversation.id)).size).toBe(1);
    const title = await startChat(ana, luis, "Otro chat");
    expect(title.status).toBe(201);
    expect(title.data.conversation.id).not.toBe(results[0].data.conversation.id);
});

test("REST y Socket.IO comparten persistencia, membresía y paginación", async () => {
    const invalid = io(base, { auth: { token: "invalido" }, autoConnect: false, reconnection: false, forceNew: true });
    sockets.push(invalid);
    const rejected = once(invalid, "connect_error");
    invalid.connect();
    expect((await rejected).message).toBe("Autenticación inválida");

    const { data: { conversation } } = await startChat(ana, luis, "Mensajes");
    const [sender, receiver, outsider] = await Promise.all([ana, luis, guest].map(account => connect(account.token)));
    const path = "/conversations/" + conversation.id + "/messages";
    const waitForSocket = once(receiver, "message:new");
    const sent = await sender.timeout(3000).emitWithAck("message:send", {
        conversationId: conversation.id, content: "Primer mensaje",
    });
    expect(sent.ok).toBe(true);
    expect(await waitForSocket).toEqual(sent.message);

    const waitForRest = once(receiver, "message:new");
    const posted = await request(path, { token: ana.token, method: "POST", body: { content: "Segundo mensaje" } });
    expect(posted.status).toBe(201);
    expect(await waitForRest).toEqual(posted.data.message);

    const typing = once(receiver, "typing:start");
    sender.emit("typing:start", { conversationId: conversation.id });
    expect(await typing).toEqual({ conversationId: conversation.id, userId: ana.user.id });

    const last = await request(path + "?limit=1", { token: luis.token });
    expect(last.data.messages.map(message => message.id)).toEqual([posted.data.message.id]);
    expect(last.data.nextCursor).toBe(posted.data.message.id);
    const previous = await request(path + "?limit=1&before=" + last.data.nextCursor, { token: luis.token });
    expect(previous.data.messages).toEqual([sent.message]);
    expect(previous.data.nextCursor).toBeNull();
    expect((await request(path + "?before=" + randomUUID(), { token: luis.token })).status).toBe(400);
    expect((await request(path, { token: guest.token })).status).toBe(403);
    expect((await request(path, { token: guest.token, method: "POST", body: { content: "Sin acceso" } })).status).toBe(403);
    const denied = await outsider.timeout(3000).emitWithAck("message:send", {
        conversationId: conversation.id, content: "Sin acceso",
    });
    expect(denied.ok).toBe(false);
    expect((await request(path, { token: luis.token })).data.messages).toHaveLength(2);
}, 12000);

test("el directorio y la lista ocultan cuentas de prueba sin borrar el historial", async () => {
    const fixture = await register("Temporal");
    const { data: { conversation } } = await startChat(ana, fixture);
    const path = "/conversations/" + conversation.id + "/messages";
    expect((await request(path, {
        token: ana.token, method: "POST", body: { content: "Historial conservado" },
    })).status).toBe(201);

    await prisma.user.update({
        where: { id: fixture.user.id },
        data: { name: luis.user.name, directoryHiddenAt: new Date() },
    });

    const directory = await request("/users?q=" + encodeURIComponent(luis.user.name), { token: ana.token });
    expect(directory.data.users.some(person => person.id === luis.user.id)).toBe(true);
    expect(directory.data.users.some(person => person.id === fixture.user.id)).toBe(false);
    const listing = await request("/conversations", { token: ana.token });
    expect(listing.data.conversations.some(item => item.id === conversation.id)).toBe(false);
    expect((await startChat(ana, fixture)).status).toBe(400);
    expect((await request(path, { token: ana.token })).data.messages[0].content).toBe("Historial conservado");
});
