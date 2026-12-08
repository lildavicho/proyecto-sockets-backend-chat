import { env } from "../../config/env.js";

export const localAccount = {
    username: "david",
    email: "david@enlace.test",
    name: "David",
};

export const localLoginEnabled = env.NODE_ENV === "development" && env.LOCAL_DEV_LOGIN;
