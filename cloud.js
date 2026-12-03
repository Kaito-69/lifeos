
const config = window.LIFEOS_CONFIG || {};

let client = null;
let initializationError = "";

async function initialize() {
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
        return null;
    }

    try {
        const { createClient } = await import(
            "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
        );

        client = createClient(
            config.supabaseUrl,
            config.supabaseAnonKey
        );

        return client;
    } catch (error) {
        initializationError = error.message;
        return null;
    }
}

const ready = initialize();

function notify(message) {
    window.lifeOS.toast(message);
}

async function status() {
    const node = document.getElementById("cloudStatus");
    if (!node) return;

    await ready;

    if (!client) {
        node.textContent = initializationError
            ? "Cloud холболтын алдаа"
            : "Local mode — Supabase тохируулаагүй";
        return;
    }

    const { data, error } = await client.auth.getSession();

    node.textContent = error
        ? error.message
        : data.session
            ? "Нэвтэрсэн: " + data.session.user.email
            : "Нэвтрээгүй";
}

async function run(action) {
    await ready;

    if (!client) {
        notify("config.js дээр Supabase тохируулна уу.");
        return;
    }

    try {
        const email = document.getElementById("cloudEmail")?.value;
        const password = document.getElementById("cloudPassword")?.value;

        if (action === "signup") {
            if (!email || !password || password.length < 8) {
                throw new Error("Email болон 8-аас дээш тэмдэгттэй нууц үг оруул.");
            }

            const { error } = await client.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: new URL("./", location.href).href
                }
            });

            if (error) throw error;

            notify("Бүртгэл үүслээ. Email баталгаажуулалтаа шалгана уу.");
        }

        if (action === "login") {
            const { error } = await client.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            notify("Амжилттай нэвтэрлээ.");
        }

        if (action === "logout") {
            const { error } = await client.auth.signOut();

            if (error) throw error;

            notify("Cloud бүртгэлээс гарлаа.");
        }

        if (action === "upload" || action === "download") {
            const { data, error } = await client.auth.getUser();

            if (error) throw error;

            const user = data.user;

            if (!user) {
                throw new Error("Эхлээд нэвтэрнэ үү.");
            }

            if (action === "upload") {
                if (!confirm("Cloud дээрх өмнөх backup-ийг солих уу?")) {
                    return;
                }

                const { error } = await client
                    .from("lifeos_data")
                    .upsert({
                        user_id: user.id,
                        payload: window.lifeOS.getState(),
                        updated_at: new Date().toISOString()
                    }, {
                        onConflict: "user_id"
                    });

                if (error) throw error;

                notify("Cloud backup хадгалагдлаа.");
            }

            if (action === "download") {
                const { data: record, error } = await client
                    .from("lifeos_data")
                    .select("payload, updated_at")
                    .eq("user_id", user.id)
                    .maybeSingle();

                if (error) throw error;

                if (!record) {
                    throw new Error("Cloud backup байхгүй байна.");
                }

                if (!confirm(
                    "Cloud backup: " + record.updated_at +
                    "\nLocal өгөгдлийг бүрэн солих уу?"
                )) {
                    return;
                }

                window.lifeOS.restore(record.payload);

                notify("Cloud backup сэргээгдлээ.");
            }
        }
    } catch (error) {
        notify(error.message || "Cloud алдаа гарлаа.");
    }

    status();
}

window.lifeCloud = { run, status };

ready.then(status);
