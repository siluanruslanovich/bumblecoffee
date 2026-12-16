import { auth, db } from "./firebase-config.js?v=5";
import { MENU_ITEMS, ADDONS_LIST } from "./menu-data.js?v=5";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
    doc,
    setDoc,
    getDoc,
    updateDoc,
    addDoc,
    deleteDoc,
    onSnapshot,
    collection,
    query,
    where,
    getDocs,
    orderBy,
    runTransaction
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
    const TELEGRAM_BOT_TOKEN = "9260899213:AAGSZzQIX37z6qAH9OO4Llm8a1HXZOxjIpU";
    const TELEGRAM_CHAT_ID = "-4731992659";

    function escapeHtml(raw) {
        return String(raw || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }

    async function sendTelegramOrderNotification(orderData) {
        const itemsLines = orderData.items
            .map((item) => `• ${escapeHtml(item.name)} × ${item.qty} — ${item.price * item.qty} ₽`)
            .join("\n");

        const messageLines = [
            `☕️ <b>НОВЫЙ ПРЕДЗАКАЗ ${escapeHtml(orderData.orderNumber)}</b>`,
            `📍 Точка: <b>${escapeHtml(orderData.branch)}</b>`,
            `⏱ Готовность: <b>${escapeHtml(orderData.pickupTime)}</b>`,
            ``,
            `👤 Гость: <b>${escapeHtml(orderData.guestName)}</b>${orderData.guestCode ? ` (${escapeHtml(orderData.guestCode)})` : ""}`,
            `📞 Телефон: <code>${escapeHtml(orderData.guestPhone)}</code>`,
            ``,
            `<b>Состав заказа:</b>`,
            itemsLines
        ];

        if (orderData.comment) {
            messageLines.push(``, `💬 Пожелания: <i>${escapeHtml(orderData.comment)}</i>`);
        }

        messageLines.push(``);
        if (orderData.pointsUsed > 0) {
            messageLines.push(`🎁 Списано баллов: -${orderData.pointsUsed} Б`);
        }
        messageLines.push(`💰 К оплате при получении: <b>${orderData.finalPay} ₽</b>`);

        try {
            await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chat_id: TELEGRAM_CHAT_ID,
                    text: messageLines.join("\n"),
                    parse_mode: "HTML"
                })
            });
        } catch (err) {
            // Заказ уже сохранён в Firestore
        }
    }

    const FALLBACK_DRINK_SVG = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
            <defs>
                <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#4d3121"/>
                    <stop offset="100%" stop-color="#24150d"/>
                </linearGradient>
                <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#ffecc8"/>
                    <stop offset="100%" stop-color="#d49b50"/>
                </linearGradient>
            </defs>
            <rect width="600" height="400" fill="url(#bg)"/>
            <circle cx="300" cy="185" r="78" fill="none" stroke="url(#gold)" stroke-width="2" opacity="0.55"/>
            <path d="M262 162h68v44a34 34 0 0 1-68 0v-44zm68 10h12a14 14 0 0 1 0 28h-12" fill="none" stroke="url(#gold)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M282 145c0-10 8-14 8-22M306 145c0-10 8-14 8-22" fill="none" stroke="url(#gold)" stroke-width="2.5" stroke-linecap="round"/>
            <text x="300" y="305" text-anchor="middle" fill="#ffecc8" font-family="Georgia, serif" font-size="24" letter-spacing="4">BUMBLE COFFEE</text>
        </svg>
    `);

    const BANNED_STEMS = [
        "хуй", "хуе", "хуя", "хуи", "хую", "пизд", "еба", "ебл", "ебн", "ёб", "ебу",
        "бля", "сук", "сучк", "муд", "пидр", "пидор", "педик", "гандон", "гондон",
        "шлюх", "шалав", "даун", "дебил", "долбоеб", "долбоёб", "залуп", "манду",
        "манда", "дроч", "сперм", "порн", "секс", "сиськ", "жоп", "говн", "дерьм",
        "мраз", "тварь", "уеб", "уёб", "чмо", "лох", "нигер", "нигг", "хач", "чурк",
        "жид", "хохл", "кацап", "наци", "гитлер", "свастик", "террор", "наркот",
        "героин", "кокаин", "мефедрон", "закладк", "fuck", "shit", "bitch", "dick",
        "cock", "pussy", "porn", "nigger", "nigga", "faggot", "slut", "whore", "cunt",
        "nazi", "hitler"
    ];

    const RESERVED_NICKS = ["admin", "админ", "модератор", "support", "поддержк"];

    function normalizeForModeration(raw) {
        const leetMap = {
            "0": "о", "3": "з", "4": "ч", "6": "б", "@": "а", "$": "с", "1": "и",
            "a": "а", "b": "б", "c": "с", "e": "е", "h": "н", "k": "к", "m": "м",
            "o": "о", "p": "р", "t": "т", "x": "х", "y": "у", "u": "у", "i": "и",
            "z": "з", "s": "с", "g": "г", "d": "д", "l": "л", "n": "н", "r": "р",
            "v": "в", "w": "в", "f": "ф", "j": "й"
        };
        const lower = raw.toLowerCase();
        let mapped = "";
        for (const ch of lower) {
            if (leetMap[ch]) {
                mapped += leetMap[ch];
            } else if (/[а-яё]/.test(ch)) {
                mapped += ch;
            }
        }
        return mapped.replace(/(.)\1+/g, "$1");
    }

    function containsProfanity(text) {
        const normalized = normalizeForModeration(text);
        const rawLowerCompact = text.toLowerCase().replace(/[^a-zа-яё]/g, "").replace(/(.)\1+/g, "$1");
        for (const stem of BANNED_STEMS) {
            if (normalized.includes(stem) || rawLowerCompact.includes(stem)) {
                return true;
            }
        }
        return false;
    }

    function formatRuPhoneMask(rawValue) {
        let digits = String(rawValue || "").replace(/\D/g, "");
        if (!digits) return "";
        if (digits[0] === "8") {
            digits = "7" + digits.slice(1);
        } else if (digits[0] === "9") {
            digits = "7" + digits;
        } else if (digits[0] !== "7") {
            digits = "7" + digits;
        }
        digits = digits.slice(0, 11);

        let result = "+7";
        if (digits.length > 1) {
            result += " (" + digits.slice(1, 4);
        }
        if (digits.length >= 4) {
            result += ")";
        }
        if (digits.length > 4) {
            result += " " + digits.slice(4, 7);
        }
        if (digits.length > 7) {
            result += "-" + digits.slice(7, 9);
        }
        if (digits.length > 9) {
            result += "-" + digits.slice(9, 11);
        }
        return result;
    }

    function validateRuPhoneNumber(rawPhone) {
        const formatted = formatRuPhoneMask(rawPhone);
        const digits = formatted.replace(/\D/g, "");

        if (digits.length !== 11 || digits[0] !== "7") {
            return { ok: false, reason: "Введите корректный российский номер (+7 9XX XXX-XX-XX)" };
        }
        if (digits[1] !== "9") {
            return { ok: false, reason: "Укажите мобильный номер телефона (код начинается с 9)" };
        }

        const subscriberPart = digits.slice(1);
        const blockedPatterns = [
            /^(\d)\1{9}$/,
            /^9000000000$/,
            /^9123456789$/,
            /^9999999999$/,
            /^9876543210$/
        ];
        for (const rx of blockedPatterns) {
            if (rx.test(subscriberPart)) {
                return { ok: false, reason: "Укажите реальный контактный номер телефона" };
            }
        }

        return { ok: true, value: formatted };
    }

    function validateNickname(rawNick) {
        const cleaned = rawNick.trim().replace(/\s+/g, " ");
        if (cleaned.length < 2 || cleaned.length > 24) {
            return { ok: false, reason: "Никнейм должен быть от 2 до 24 символов" };
        }
        if (!/^[a-zA-Zа-яА-ЯёЁ0-9 _.-]+$/.test(cleaned)) {
            return { ok: false, reason: "Разрешены только буквы, цифры, пробел и _ . -" };
        }
        if (/(http|www\.|\.ru|\.com|\.net|\.org|t\.me|@)/i.test(cleaned)) {
            return { ok: false, reason: "Ссылки и упоминания в никнейме запрещены" };
        }
        const normalized = normalizeForModeration(cleaned);
        for (const word of RESERVED_NICKS) {
            if (normalized.includes(word)) {
                return { ok: false, reason: "Этот никнейм зарезервирован" };
            }
        }
        if (containsProfanity(cleaned)) {
            return { ok: false, reason: "Никнейм не прошёл проверку модерации" };
        }
        return { ok: true, value: cleaned };
    }

    function validateCommentText(rawText) {
        const cleaned = rawText.trim().replace(/\s+/g, " ");
        if (cleaned.length < 1 || cleaned.length > 500) {
            return { ok: false, reason: "Комментарий должен быть от 1 до 500 символов" };
        }
        if (/(http|www\.|\.ru|\.com|\.net|\.org|t\.me)/i.test(cleaned)) {
            return { ok: false, reason: "Ссылки в комментариях запрещены" };
        }
        if (containsProfanity(cleaned)) {
            return { ok: false, reason: "Комментарий не прошёл фильтр цензуры" };
        }
        return { ok: true, value: cleaned };
    }

    function analyzeImageSafety(imgElement) {
        const sampleSize = 96;
        const canvas = document.createElement("canvas");
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(imgElement, 0, 0, sampleSize, sampleSize);

        const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
        let totalSkin = 0;
        let borderSkin = 0;
        const totalPixels = sampleSize * sampleSize;
        let borderPixels = 0;

        for (let y = 0; y < sampleSize; y++) {
            for (let x = 0; x < sampleSize; x++) {
                const idx = (y * sampleSize + x) * 4;
                const r = data[idx];
                const g = data[idx + 1];
                const b = data[idx + 2];

                const yVal = 0.299 * r + 0.587 * g + 0.114 * b;
                const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
                const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

                const isRgbSkin =
                    r > 95 && g > 40 && b > 20 &&
                    Math.max(r, g, b) - Math.min(r, g, b) > 15 &&
                    Math.abs(r - g) > 15 && r > g && r > b;

                const isYcbcrSkin =
                    yVal > 75 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173;

                const isSkin = isRgbSkin && isYcbcrSkin;
                const inCenter = x >= 24 && x <= 72 && y >= 18 && y <= 76;

                if (!inCenter) {
                    borderPixels++;
                    if (isSkin) borderSkin++;
                }
                if (isSkin) totalSkin++;
            }
        }

        const totalRatio = totalSkin / totalPixels;
        const borderRatio = borderSkin / borderPixels;

        if (totalRatio > 0.58) {
            return false;
        }
        if (totalRatio > 0.44 && borderRatio > 0.42) {
            return false;
        }
        return true;
    }

    function processImageFile(file, maxSize, squareCrop) {
        return new Promise((resolve, reject) => {
            if (!file || !file.type.startsWith("image/")) {
                reject(new Error("Выберите изображение (JPG, PNG или WebP)"));
                return;
            }
            if (file.size > 6 * 1024 * 1024) {
                reject(new Error("Размер файла не должен превышать 6 МБ"));
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    if (!analyzeImageSafety(img)) {
                        reject(new Error("Фото отклонено фильтром безопасности"));
                        return;
                    }

                    const outCanvas = document.createElement("canvas");
                    const outCtx = outCanvas.getContext("2d");

                    if (squareCrop) {
                        outCanvas.width = maxSize;
                        outCanvas.height = maxSize;
                        const minSide = Math.min(img.width, img.height);
                        const sx = (img.width - minSide) / 2;
                        const sy = (img.height - minSide) / 2;
                        outCtx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxSize, maxSize);
                    } else {
                        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
                        outCanvas.width = Math.round(img.width * scale);
                        outCanvas.height = Math.round(img.height * scale);
                        outCtx.drawImage(img, 0, 0, outCanvas.width, outCanvas.height);
                    }

                    resolve(outCanvas.toDataURL("image/jpeg", 0.82));
                };
                img.onerror = () => reject(new Error("Не удалось обработать изображение"));
                img.src = reader.result;
            };
            reader.onerror = () => reject(new Error("Ошибка чтения файла"));
            reader.readAsDataURL(file);
        });
    }

    function formatDateRu(isoString) {
        if (!isoString) return "";
        const date = new Date(isoString);
        return date.toLocaleString("ru-RU", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    const headerProfileLabel = document.getElementById("header-profile-label");
    const headerBalanceBadge = document.getElementById("header-balance-badge");
    const headerAvatarWrap = document.getElementById("header-avatar-wrap");
    const authView = document.getElementById("auth-view");
    const profileView = document.getElementById("profile-view");
    const guestNicknameDisplay = document.getElementById("guest-nickname-display");
    const modalAvatarBox = document.getElementById("modal-avatar-box");
    const balanceValueEl = document.getElementById("guest-balance-value");
    const guestCodeTextEl = document.getElementById("guest-code-text");
    const qrContainer = document.getElementById("guest-qr-code");
    const authFeedback = document.getElementById("auth-feedback");
    const profileStatusMsg = document.getElementById("profile-status-msg");
    const ownerPostComposer = document.getElementById("owner-post-composer");
    const baristaTerminalLink = document.getElementById("open-barista-terminal-link");

    const DEFAULT_AVATAR_SVG = `
        <svg class="profile-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="12" cy="8" r="4"/>
            <path d="M4.5 20.2c1.6-3.7 4.4-5.4 7.5-5.4s5.9 1.7 7.5 5.4"/>
        </svg>`;

    const MODAL_AVATAR_SVG = `
        <svg class="modal-avatar-placeholder" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="8" r="4"/>
            <path d="M4.5 20.2c1.6-3.7 4.4-5.4 7.5-5.4s5.9 1.7 7.5 5.4"/>
        </svg>`;

    let unsubscribeProfile = null;
    let unsubscribeGuestOrders = null;
    let renderedQrCode = "";
    let currentUserUid = null;
    let currentNickname = "Гость";
    let currentAvatarUrl = "";
    let currentUserRole = "guest";
    let currentUserBalance = 0;
    let currentGuestCode = "";

    function renderAvatars(avatarUrl) {
        if (avatarUrl && avatarUrl.startsWith("data:image/")) {
            headerAvatarWrap.innerHTML = `<img src="${avatarUrl}" alt="Аватар">`;
            modalAvatarBox.innerHTML = `<img src="${avatarUrl}" alt="Аватар профиля">`;
        } else {
            headerAvatarWrap.innerHTML = DEFAULT_AVATAR_SVG;
            modalAvatarBox.innerHTML = MODAL_AVATAR_SVG;
        }
    }

    function updateRoleVisibility() {
        if (currentUserRole === "owner") {
            ownerPostComposer.classList.remove("hidden");
        } else {
            ownerPostComposer.classList.add("hidden");
        }

        if (baristaTerminalLink) {
            if (currentUserRole === "barista" || currentUserRole === "owner") {
                baristaTerminalLink.classList.remove("hidden");
            } else {
                baristaTerminalLink.classList.add("hidden");
            }
        }

        renderPostsList();
    }

    async function generateUniqueGuestCode() {
        for (let attempt = 0; attempt < 15; attempt++) {
            const code = `BC-${Math.floor(1000 + Math.random() * 9000)}`;
            const q = query(collection(db, "profiles"), where("guestCode", "==", code));
            const snap = await getDocs(q);
            if (snap.empty) {
                return code;
            }
        }
        return `BC-${Date.now().toString().slice(-6)}`;
    }

    function renderQr(code) {
        if (!qrContainer || typeof QRCode === "undefined" || renderedQrCode === code) {
            return;
        }
        qrContainer.innerHTML = "";
        new QRCode(qrContainer, {
            text: code,
            width: 172,
            height: 172,
            colorDark: "#2b190e",
            colorLight: "#fffaf2",
            correctLevel: QRCode.CorrectLevel.H
        });
        renderedQrCode = code;
    }

    function mapAuthError(error) {
        switch (error.code) {
            case "auth/email-already-in-use":
                return "Этот Email уже зарегистрирован";
            case "auth/invalid-email":
                return "Некорректный формат Email";
            case "auth/weak-password":
                return "Пароль должен быть не менее 6 символов";
            case "auth/invalid-credential":
            case "auth/wrong-password":
            case "auth/user-not-found":
                return "Неверный Email или пароль";
            default:
                return "Ошибка соединения с сервером";
        }
    }

    onAuthStateChanged(auth, async (user) => {
        if (unsubscribeProfile) {
            unsubscribeProfile();
            unsubscribeProfile = null;
        }
        if (unsubscribeGuestOrders) {
            unsubscribeGuestOrders();
            unsubscribeGuestOrders = null;
        }

        if (user) {
            currentUserUid = user.uid;
            authView.classList.add("hidden");
            profileView.classList.remove("hidden");
            headerBalanceBadge.classList.remove("hidden");

            const profileRef = doc(db, "profiles", user.uid);
            const snap = await getDoc(profileRef);

            if (!snap.exists()) {
                const newCode = await generateUniqueGuestCode();
                await setDoc(profileRef, {
                    uid: user.uid,
                    name: "Гость",
                    email: user.email,
                    guestCode: newCode,
                    balance: 0,
                    avatarUrl: "",
                    role: "guest",
                    createdAt: new Date().toISOString()
                });
            }

            unsubscribeProfile = onSnapshot(profileRef, (docSnap) => {
                if (!docSnap.exists()) {
                    return;
                }
                const data = docSnap.data();
                currentNickname = data.name || "Гость";
                currentAvatarUrl = data.avatarUrl || "";
                currentUserRole = data.role || "guest";
                currentUserBalance = Number(data.balance) || 0;
                currentGuestCode = data.guestCode || "BC-0000";

                headerProfileLabel.textContent = currentNickname;
                headerBalanceBadge.textContent = `${currentUserBalance} Б`;
                guestNicknameDisplay.textContent = currentNickname;
                balanceValueEl.textContent = currentUserBalance;
                guestCodeTextEl.textContent = currentGuestCode;
                renderAvatars(currentAvatarUrl);
                renderQr(currentGuestCode);
                updateRoleVisibility();
                syncPreorderLoyaltyUI();
            });

            subscribeGuestOrders(user.uid);
        } else {
            currentUserUid = null;
            currentNickname = "Гость";
            currentAvatarUrl = "";
            currentUserRole = "guest";
            currentUserBalance = 0;
            currentGuestCode = "";
            authView.classList.remove("hidden");
            profileView.classList.add("hidden");
            headerProfileLabel.textContent = "Войти";
            headerBalanceBadge.classList.add("hidden");
            renderAvatars("");
            renderedQrCode = "";
            updateRoleVisibility();
            syncPreorderLoyaltyUI();
            renderGuestOrders([]);
        }
    });

    const openNickEditBtn = document.getElementById("open-nick-edit-btn");
    const cancelNickEditBtn = document.getElementById("cancel-nick-edit-btn");
    const nicknameDisplayRow = document.getElementById("nickname-display-row");
    const nicknameEditForm = document.getElementById("nickname-edit-form");
    const nicknameEditInput = document.getElementById("nickname-edit-input");

    openNickEditBtn.addEventListener("click", () => {
        profileStatusMsg.textContent = "";
        nicknameEditInput.value = currentNickname;
        nicknameDisplayRow.classList.add("hidden");
        nicknameEditForm.classList.remove("hidden");
        nicknameEditInput.focus();
    });

    cancelNickEditBtn.addEventListener("click", () => {
        nicknameEditForm.classList.add("hidden");
        nicknameDisplayRow.classList.remove("hidden");
        profileStatusMsg.textContent = "";
    });

    nicknameEditForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!currentUserUid) return;

        const check = validateNickname(nicknameEditInput.value);
        if (!check.ok) {
            profileStatusMsg.textContent = check.reason;
            return;
        }

        profileStatusMsg.textContent = "Сохраняем никнейм...";
        try {
            await updateDoc(doc(db, "profiles", currentUserUid), {
                name: check.value
            });
            nicknameEditForm.classList.add("hidden");
            nicknameDisplayRow.classList.remove("hidden");
            profileStatusMsg.textContent = "Никнейм обновлён";
        } catch (err) {
            profileStatusMsg.textContent = "Не удалось обновить никнейм";
        }
    });

    const avatarFileInput = document.getElementById("avatar-file-input");
    avatarFileInput.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        avatarFileInput.value = "";
        if (!file || !currentUserUid) return;

        profileStatusMsg.textContent = "Проверяем и загружаем фото...";
        try {
            const safeDataUrl = await processImageFile(file, 160, true);
            await updateDoc(doc(db, "profiles", currentUserUid), {
                avatarUrl: safeDataUrl
            });
            profileStatusMsg.textContent = "Аватарка обновлена";
        } catch (err) {
            profileStatusMsg.textContent = err.message || "Не удалось загрузить фото";
        }
    });

    const authTabs = document.querySelectorAll(".auth-tab");
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");

    authTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            authTabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            authFeedback.textContent = "";

            if (tab.dataset.authTab === "login") {
                loginForm.classList.remove("hidden");
                registerForm.classList.add("hidden");
            } else {
                registerForm.classList.remove("hidden");
                loginForm.classList.add("hidden");
            }
        });
    });

    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        authFeedback.textContent = "Входим в аккаунт...";
        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;

        try {
            await signInWithEmailAndPassword(auth, email, password);
            authFeedback.textContent = "";
            loginForm.reset();
        } catch (error) {
            authFeedback.textContent = mapAuthError(error);
        }
    });

    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const rawNick = document.getElementById("reg-name").value;
        const nickCheck = validateNickname(rawNick);
        if (!nickCheck.ok) {
            authFeedback.textContent = nickCheck.reason;
            return;
        }

        authFeedback.textContent = "Создаем карту гостя...";
        const email = document.getElementById("reg-email").value.trim();
        const password = document.getElementById("reg-password").value;

        try {
            const cred = await createUserWithEmailAndPassword(auth, email, password);
            const guestCode = await generateUniqueGuestCode();

            await setDoc(doc(db, "profiles", cred.user.uid), {
                uid: cred.user.uid,
                name: nickCheck.value,
                email: email,
                guestCode: guestCode,
                balance: 0,
                avatarUrl: "",
                role: "guest",
                createdAt: new Date().toISOString()
            });

            authFeedback.textContent = "";
            registerForm.reset();
        } catch (error) {
            authFeedback.textContent = mapAuthError(error);
        }
    });

    const logoutBtn = document.getElementById("logout-btn");
    logoutBtn.addEventListener("click", async () => {
        await signOut(auth);
    });

    const openProfileBtn = document.getElementById("open-profile-btn");
    const closeProfileBtn = document.getElementById("close-profile-btn");
    const profileModal = document.getElementById("profile-modal");

    function openModal() {
        profileStatusMsg.textContent = "";
        profileModal.classList.add("open");
        profileModal.setAttribute("aria-hidden", "false");
    }

    function closeModal() {
        profileModal.classList.remove("open");
        profileModal.setAttribute("aria-hidden", "true");
        nicknameEditForm.classList.add("hidden");
        nicknameDisplayRow.classList.remove("hidden");
    }

    openProfileBtn.addEventListener("click", openModal);
    closeProfileBtn.addEventListener("click", closeModal);

    profileModal.addEventListener("click", (e) => {
        if (e.target === profileModal) {
            closeModal();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && profileModal.classList.contains("open")) {
            closeModal();
        }
    });

    const homeView = document.getElementById("home-view");
    const menuView = document.getElementById("menu-view");
    const preorderView = document.getElementById("preorder-view");
    const postsView = document.getElementById("posts-view");
    const preorderGuestNameInput = document.getElementById("preorder-guest-name");
    const preorderGuestPhoneInput = document.getElementById("preorder-guest-phone");

    if (preorderGuestPhoneInput) {
        preorderGuestPhoneInput.addEventListener("input", (e) => {
            e.target.value = formatRuPhoneMask(e.target.value);
        });
    }

    function showSection(sectionName) {
        homeView.classList.add("hidden");
        menuView.classList.add("hidden");
        preorderView.classList.add("hidden");
        postsView.classList.add("hidden");

        if (sectionName === "menu") {
            menuView.classList.remove("hidden");
            renderMenuShowcase();
        } else if (sectionName === "preorder") {
            preorderView.classList.remove("hidden");
            if (currentUserUid && preorderGuestNameInput && !preorderGuestNameInput.value) {
                preorderGuestNameInput.value = currentNickname;
            }
            renderPreorderCatalog();
            renderPreorderCart();
            syncPreorderLoyaltyUI();
        } else if (sectionName === "posts") {
            postsView.classList.remove("hidden");
            startPostsSubscription();
        } else {
            homeView.classList.remove("hidden");
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    document.getElementById("nav-menu-btn").addEventListener("click", () => showSection("menu"));
    document.getElementById("nav-preorder-btn").addEventListener("click", () => showSection("preorder"));
    document.getElementById("nav-posts-btn").addEventListener("click", () => showSection("posts"));

    document.getElementById("back-from-menu-btn").addEventListener("click", () => showSection("home"));
    document.getElementById("back-from-preorder-btn").addEventListener("click", () => showSection("home"));
    document.getElementById("back-from-posts-btn").addEventListener("click", () => showSection("home"));
    document.getElementById("go-preorder-from-menu-btn").addEventListener("click", () => showSection("preorder"));

    const safeMenuItems = Array.isArray(MENU_ITEMS) ? MENU_ITEMS : [];
    const safeAddonsList = Array.isArray(ADDONS_LIST) ? ADDONS_LIST : [];
    const cartEntries = {};
    const itemSelectionState = {};
    let activeMenuCat = "Все";
    let activePreorderCat = "Все";
    const categories = ["Все", ...new Set(safeMenuItems.map((item) => item.category))];

    function getItemVariants(item) {
        if (Array.isArray(item.variants) && item.variants.length > 0) {
            return item.variants;
        }
        return [{ label: item.volume || "Стандарт", price: Number(item.price) || 200 }];
    }

    function getSelectionState(itemId) {
        if (!itemSelectionState[itemId]) {
            itemSelectionState[itemId] = {
                variantIdx: 0,
                addonIds: []
            };
        }
        return itemSelectionState[itemId];
    }

    function calculateConfiguredItem(item) {
        const variants = getItemVariants(item);
        const state = getSelectionState(item.id);
        const variant = variants[state.variantIdx] || variants[0];
        const selectedAddons = safeAddonsList.filter((a) => state.addonIds.includes(a.id));
        const addonsSum = selectedAddons.reduce((s, a) => s + a.price, 0);
        const unitPrice = variant.price + addonsSum;

        const variantPart = variants.length > 1 ? variant.label : "";
        const addonsPart = selectedAddons.map((a) => a.name).join(", ");
        const detailsLabel = [variantPart, addonsPart].filter(Boolean).join(" • ");

        const displayName = detailsLabel ? `${item.name} (${detailsLabel})` : item.name;
        const key = `${item.id}__${state.variantIdx}__${state.addonIds.slice().sort().join(",")}`;

        return {
            key,
            itemId: item.id,
            name: displayName,
            detailsLabel,
            unitPrice
        };
    }

    function addConfiguredToCart(item) {
        const cfg = calculateConfiguredItem(item);
        if (!cartEntries[cfg.key]) {
            cartEntries[cfg.key] = {
                key: cfg.key,
                itemId: cfg.itemId,
                name: cfg.name,
                baseName: item.name,
                detailsLabel: cfg.detailsLabel,
                price: cfg.unitPrice,
                qty: 0
            };
        }
        cartEntries[cfg.key].qty += 1;
        syncCartBadges();
    }

    function updateCartEntryQty(key, delta) {
        if (!cartEntries[key]) return;
        cartEntries[key].qty += delta;
        if (cartEntries[key].qty <= 0) {
            delete cartEntries[key];
        }
        syncCartBadges();
        renderPreorderCart();
    }

    function getCartTotalCount() {
        return Object.values(cartEntries).reduce((sum, entry) => sum + entry.qty, 0);
    }

    function getCartSubtotal() {
        return Object.values(cartEntries).reduce((sum, entry) => sum + entry.price * entry.qty, 0);
    }

    function syncCartBadges() {
        const badge = document.getElementById("menu-cart-badge");
        if (badge) {
            badge.textContent = getCartTotalCount();
        }
    }

    function renderCategoryPills(containerId, activeCat, onSelect) {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = "";
        categories.forEach((cat) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `cat-pill${cat === activeCat ? " active" : ""}`;
            btn.textContent = cat;
            btn.addEventListener("click", () => onSelect(cat));
            container.appendChild(btn);
        });
    }

    function buildAddonsBlock(item, onUpdate) {
        const state = getSelectionState(item.id);
        const details = document.createElement("details");
        details.className = "addons-details";
        if (state.addonIds.length > 0) {
            details.open = true;
        }

        const summary = document.createElement("summary");
        summary.className = "addons-summary";
        summary.textContent = state.addonIds.length > 0
            ? `Добавки выбраны (${state.addonIds.length})`
            : "+ Добавить молоко, сироп или маршмеллоу";
        details.appendChild(summary);

        const list = document.createElement("div");
        list.className = "addons-checklist";

        safeAddonsList.forEach((addon) => {
            const label = document.createElement("label");
            label.className = "addon-option-label";

            const left = document.createElement("span");
            left.className = "addon-option-left";

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.checked = state.addonIds.includes(addon.id);
            cb.addEventListener("change", () => {
                if (cb.checked) {
                    if (!state.addonIds.includes(addon.id)) {
                        state.addonIds.push(addon.id);
                    }
                } else {
                    state.addonIds = state.addonIds.filter((id) => id !== addon.id);
                }
                onUpdate();
            });

            const nameSpan = document.createElement("span");
            nameSpan.textContent = addon.isNew ? `${addon.name} (новинка)` : addon.name;

            left.appendChild(cb);
            left.appendChild(nameSpan);

            const priceSpan = document.createElement("span");
            priceSpan.className = "addon-price-tag";
            priceSpan.textContent = `+${addon.price} ₽`;

            label.appendChild(left);
            label.appendChild(priceSpan);
            list.appendChild(label);
        });

        details.appendChild(list);
        return details;
    }

    function renderMenuShowcase() {
        renderCategoryPills("menu-category-pills", activeMenuCat, (cat) => {
            activeMenuCat = cat;
            renderMenuShowcase();
        });

        const grid = document.getElementById("menu-cards-grid");
        if (!grid) return;
        grid.innerHTML = "";
        const filtered = activeMenuCat === "Все"
            ? safeMenuItems
            : safeMenuItems.filter((i) => i.category === activeMenuCat);

        filtered.forEach((item, index) => {
            const variants = getItemVariants(item);
            const state = getSelectionState(item.id);
            const cfg = calculateConfiguredItem(item);

            const card = document.createElement("article");
            card.className = "menu-item-card";
            card.style.animationDelay = `${Math.min(index * 40, 360)}ms`;

            const photoWrap = document.createElement("div");
            photoWrap.className = "menu-card-photo-wrap";
            const img = document.createElement("img");
            img.src = item.image || FALLBACK_DRINK_SVG;
            img.alt = item.name;
            img.loading = "lazy";
            img.onerror = () => {
                img.onerror = null;
                img.src = FALLBACK_DRINK_SVG;
            };
            photoWrap.appendChild(img);

            if (item.isNew) {
                const badge = document.createElement("span");
                badge.className = "new-item-badge";
                badge.textContent = "Новинка";
                photoWrap.appendChild(badge);
            }

            const body = document.createElement("div");
            body.className = "menu-card-body";

            const topInfo = document.createElement("div");
            const catEl = document.createElement("span");
            catEl.className = "menu-item-cat";
            catEl.textContent = item.category;

            const titleEl = document.createElement("h3");
            titleEl.className = "menu-item-title";
            titleEl.textContent = item.name;

            topInfo.appendChild(catEl);
            topInfo.appendChild(titleEl);

            if (variants.length > 1) {
                const variantsRow = document.createElement("div");
                variantsRow.className = "variant-selector-row";
                variants.forEach((v, idx) => {
                    const chip = document.createElement("button");
                    chip.type = "button";
                    chip.className = `variant-chip${idx === state.variantIdx ? " active" : ""}`;
                    chip.textContent = `${v.label} — ${v.price} ₽`;
                    chip.addEventListener("click", () => {
                        state.variantIdx = idx;
                        renderMenuShowcase();
                    });
                    variantsRow.appendChild(chip);
                });
                topInfo.appendChild(variantsRow);
            }

            topInfo.appendChild(buildAddonsBlock(item, () => renderMenuShowcase()));

            const footer = document.createElement("div");
            footer.className = "menu-item-footer";

            const priceEl = document.createElement("span");
            priceEl.className = "menu-item-price";
            priceEl.textContent = `${cfg.unitPrice} ₽`;

            const addBtn = document.createElement("button");
            addBtn.type = "button";
            addBtn.className = "add-cart-btn";
            addBtn.textContent = "В предзаказ";
            addBtn.addEventListener("click", () => {
                addConfiguredToCart(item);
                addBtn.textContent = "Добавлено ✓";
                setTimeout(() => {
                    addBtn.textContent = "В предзаказ";
                }, 900);
            });

            footer.appendChild(priceEl);
            footer.appendChild(addBtn);

            body.appendChild(topInfo);
            body.appendChild(footer);

            card.appendChild(photoWrap);
            card.appendChild(body);
            grid.appendChild(card);
        });
    }

    function renderPreorderCatalog() {
        renderCategoryPills("preorder-category-pills", activePreorderCat, (cat) => {
            activePreorderCat = cat;
            renderPreorderCatalog();
        });

        const list = document.getElementById("preorder-menu-list");
        if (!list) return;
        list.innerHTML = "";

        const filtered = activePreorderCat === "Все"
            ? safeMenuItems
            : safeMenuItems.filter((i) => i.category === activePreorderCat);

        filtered.forEach((item, index) => {
            const variants = getItemVariants(item);
            const state = getSelectionState(item.id);
            const cfg = calculateConfiguredItem(item);

            const row = document.createElement("div");
            row.className = "preorder-row-item";
            row.style.animationDelay = `${Math.min(index * 30, 300)}ms`;

            const thumb = document.createElement("img");
            thumb.className = "preorder-thumb";
            thumb.src = item.image || FALLBACK_DRINK_SVG;
            thumb.alt = item.name;
            thumb.loading = "lazy";
            thumb.onerror = () => {
                thumb.onerror = null;
                thumb.src = FALLBACK_DRINK_SVG;
            };

            const info = document.createElement("div");
            info.className = "preorder-row-info";

            const nameEl = document.createElement("span");
            nameEl.className = "preorder-row-name";
            nameEl.textContent = item.isNew ? `${item.name} • Новинка` : item.name;
            info.appendChild(nameEl);

            if (variants.length > 1) {
                const variantsRow = document.createElement("div");
                variantsRow.className = "variant-selector-row";
                variants.forEach((v, idx) => {
                    const chip = document.createElement("button");
                    chip.type = "button";
                    chip.className = `variant-chip${idx === state.variantIdx ? " active" : ""}`;
                    chip.textContent = `${v.label} (${v.price} ₽)`;
                    chip.addEventListener("click", () => {
                        state.variantIdx = idx;
                        renderPreorderCatalog();
                    });
                    variantsRow.appendChild(chip);
                });
                info.appendChild(variantsRow);
            }

            info.appendChild(buildAddonsBlock(item, () => renderPreorderCatalog()));

            const actions = document.createElement("div");
            actions.className = "preorder-row-actions";

            const priceTag = document.createElement("strong");
            priceTag.className = "menu-item-price";
            priceTag.textContent = `${cfg.unitPrice} ₽`;

            const addBtn = document.createElement("button");
            addBtn.type = "button";
            addBtn.className = "add-cart-btn";
            addBtn.textContent = "+ Добавить";
            addBtn.addEventListener("click", () => {
                addConfiguredToCart(item);
                renderPreorderCart();
                addBtn.textContent = "Добавлено ✓";
                setTimeout(() => {
                    addBtn.textContent = "+ Добавить";
                }, 700);
            });

            actions.appendChild(priceTag);
            actions.appendChild(addBtn);

            row.appendChild(thumb);
            row.appendChild(info);
            row.appendChild(actions);
            list.appendChild(row);
        });
    }

    const preorderLoyaltyBox = document.getElementById("preorder-loyalty-box");
    const preorderAvailablePointsEl = document.getElementById("preorder-available-points");
    const usePointsCheckbox = document.getElementById("use-points-checkbox");
    const redeemControlsRow = document.getElementById("redeem-controls-row");
    const redeemPointsInput = document.getElementById("redeem-points-input");
    const redeemMaxBtn = document.getElementById("redeem-max-btn");
    const preorderFeedback = document.getElementById("preorder-feedback");
    const submitPreorderBtn = document.getElementById("submit-preorder-btn");

    function syncPreorderLoyaltyUI() {
        if (submitPreorderBtn) {
            const btnText = submitPreorderBtn.querySelector(".btn-text");
            if (btnText) {
                btnText.textContent = currentUserUid
                    ? "Оформить предзаказ"
                    : "Войти для оформления предзаказа";
            }
        }

        if (currentUserUid && currentUserBalance > 0) {
            preorderLoyaltyBox.classList.remove("hidden");
            preorderAvailablePointsEl.textContent = currentUserBalance;
        } else {
            preorderLoyaltyBox.classList.add("hidden");
            usePointsCheckbox.checked = false;
            redeemControlsRow.classList.add("hidden");
            redeemPointsInput.value = 0;
        }
        recalculatePreorderTotals();
    }

    usePointsCheckbox.addEventListener("change", () => {
        if (usePointsCheckbox.checked) {
            redeemControlsRow.classList.remove("hidden");
            const subtotal = getCartSubtotal();
            redeemPointsInput.value = Math.min(currentUserBalance, subtotal);
        } else {
            redeemControlsRow.classList.add("hidden");
            redeemPointsInput.value = 0;
        }
        recalculatePreorderTotals();
    });

    redeemMaxBtn.addEventListener("click", () => {
        const subtotal = getCartSubtotal();
        redeemPointsInput.value = Math.min(currentUserBalance, subtotal);
        recalculatePreorderTotals();
    });

    redeemPointsInput.addEventListener("input", recalculatePreorderTotals);

    function recalculatePreorderTotals() {
        const subtotal = getCartSubtotal();
        let pointsUsed = 0;

        if (currentUserUid && usePointsCheckbox.checked && subtotal > 0) {
            const rawPts = Math.floor(Number(redeemPointsInput.value) || 0);
            const maxAllowed = Math.min(currentUserBalance, subtotal);
            pointsUsed = Math.max(0, Math.min(rawPts, maxAllowed));
            if (rawPts > maxAllowed) {
                redeemPointsInput.value = maxAllowed;
            }
        }

        const finalPay = Math.max(0, subtotal - pointsUsed);
        const cashback = Math.floor(finalPay * 0.05);

        document.getElementById("preorder-subtotal").textContent = `${subtotal} ₽`;
        document.getElementById("preorder-discount").textContent = pointsUsed > 0 ? `-${pointsUsed} ₽` : "0 ₽";
        document.getElementById("preorder-final-total").textContent = `${finalPay} ₽`;
        document.getElementById("preorder-cashback-hint").textContent = currentUserUid
            ? `Начислим +${cashback} баллов (5%) после выдачи заказа`
            : "Предзаказ доступен только авторизованным гостям";

        return { subtotal, pointsUsed, finalPay, cashback };
    }

    function renderPreorderCart() {
        const cartList = document.getElementById("preorder-cart-list");
        if (!cartList) return;
        cartList.innerHTML = "";

        const entries = Object.values(cartEntries).filter((e) => e.qty > 0);
        if (entries.length === 0) {
            const empty = document.createElement("div");
            empty.className = "empty-cart-note";
            empty.textContent = "Выберите напитки слева, чтобы собрать предзаказ";
            cartList.appendChild(empty);
            recalculatePreorderTotals();
            return;
        }

        entries.forEach((entry) => {
            const line = document.createElement("div");
            line.className = "cart-line-item";

            const details = document.createElement("div");
            details.className = "cart-line-details";

            const title = document.createElement("span");
            title.textContent = entry.baseName;
            details.appendChild(title);

            if (entry.detailsLabel) {
                const meta = document.createElement("span");
                meta.className = "cart-line-meta";
                meta.textContent = entry.detailsLabel;
                details.appendChild(meta);
            }

            const controls = document.createElement("div");
            controls.className = "cart-line-controls";

            const minusBtn = document.createElement("button");
            minusBtn.type = "button";
            minusBtn.className = "qty-btn";
            minusBtn.textContent = "−";
            minusBtn.addEventListener("click", () => updateCartEntryQty(entry.key, -1));

            const qtySpan = document.createElement("span");
            qtySpan.className = "qty-val";
            qtySpan.textContent = entry.qty;

            const plusBtn = document.createElement("button");
            plusBtn.type = "button";
            plusBtn.className = "qty-btn";
            plusBtn.textContent = "+";
            plusBtn.addEventListener("click", () => updateCartEntryQty(entry.key, 1));

            const sumStrong = document.createElement("strong");
            sumStrong.textContent = `${entry.price * entry.qty} ₽`;

            controls.appendChild(minusBtn);
            controls.appendChild(qtySpan);
            controls.appendChild(plusBtn);
            controls.appendChild(sumStrong);

            line.appendChild(details);
            line.appendChild(controls);
            cartList.appendChild(line);
        });

        recalculatePreorderTotals();
    }

    const preorderForm = document.getElementById("preorder-form");
    preorderForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const honeypot = document.getElementById("preorder-hp-field");
        if (honeypot && honeypot.value.trim() !== "") {
            return;
        }

        if (!currentUserUid) {
            openModal();
            authFeedback.textContent = "Войдите или зарегистрируйтесь, чтобы оформить предзаказ";
            return;
        }

        const entries = Object.values(cartEntries).filter((x) => x.qty > 0);
        if (entries.length === 0) {
            preorderFeedback.textContent = "Добавьте хотя бы одну позицию в предзаказ";
            return;
        }

        const guestName = preorderGuestNameInput.value.trim();
        if (guestName.length < 2) {
            preorderFeedback.textContent = "Укажите ваше имя для выдачи заказа";
            preorderGuestNameInput.focus();
            return;
        }

        const phoneCheck = validateRuPhoneNumber(preorderGuestPhoneInput.value);
        if (!phoneCheck.ok) {
            preorderFeedback.textContent = phoneCheck.reason;
            preorderGuestPhoneInput.focus();
            return;
        }
        preorderGuestPhoneInput.value = phoneCheck.value;

        const comment = document.getElementById("preorder-comment").value.trim();

        if (containsProfanity(guestName) || containsProfanity(comment)) {
            preorderFeedback.textContent = "Проверьте текст на недопустимые выражения";
            return;
        }

        const branch = document.getElementById("preorder-branch").value;
        const pickupTime = document.getElementById("preorder-time").value;
        const { subtotal, pointsUsed, finalPay } = recalculatePreorderTotals();

        const orderItems = entries.map((entry) => ({
            id: entry.itemId,
            name: entry.name,
            qty: entry.qty,
            price: entry.price
        }));

        submitPreorderBtn.disabled = true;
        preorderFeedback.textContent = "Отправляем предзаказ в кофейню...";

        try {
            if (pointsUsed > 0) {
                const profileRef = doc(db, "profiles", currentUserUid);
                await runTransaction(db, async (tx) => {
                    const snap = await tx.get(profileRef);
                    if (!snap.exists()) {
                        throw new Error("Профиль гостя не найден");
                    }
                    const bal = Number(snap.data().balance) || 0;
                    if (pointsUsed > bal) {
                        throw new Error("Недостаточно баллов для списания");
                    }
                    tx.update(profileRef, { balance: bal - pointsUsed });
                });
            }

            const orderNumber = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
            const orderPayload = {
                orderNumber: orderNumber,
                branch: branch,
                pickupTime: pickupTime,
                guestUid: currentUserUid,
                guestCode: currentGuestCode || "",
                guestName: guestName,
                guestPhone: phoneCheck.value,
                comment: comment,
                items: orderItems,
                subtotal: subtotal,
                pointsUsed: pointsUsed,
                finalPay: finalPay,
                status: "new",
                cashbackGranted: false,
                createdAt: new Date().toISOString()
            };

            await addDoc(collection(db, "preorders"), orderPayload);
            await sendTelegramOrderNotification(orderPayload);

            Object.keys(cartEntries).forEach((k) => delete cartEntries[k]);
            syncCartBadges();
            usePointsCheckbox.checked = false;
            redeemControlsRow.classList.add("hidden");
            redeemPointsInput.value = 0;
            document.getElementById("preorder-comment").value = "";
            renderPreorderCart();

            preorderFeedback.textContent = `Предзаказ ${orderNumber} отправлен в ${branch}!`;
        } catch (err) {
            preorderFeedback.textContent = err.message || "Ошибка при оформлении предзаказа";
        } finally {
            submitPreorderBtn.disabled = false;
        }
    });

    function mapOrderStatusRu(status) {
        switch (status) {
            case "new":
                return "Принят кофейней";
            case "preparing":
                return "Готовится";
            case "ready":
                return "Готов к выдаче";
            case "completed":
                return "Выдан";
            default:
                return "В обработке";
        }
    }

    function subscribeGuestOrders(uid) {
        const q = query(
            collection(db, "preorders"),
            where("guestUid", "==", uid)
        );
        unsubscribeGuestOrders = onSnapshot(q, (snap) => {
            const orders = [];
            snap.forEach((d) => orders.push({ id: d.id, ...d.data() }));
            orders.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
            renderGuestOrders(orders.slice(0, 6));
        });
    }

    function renderGuestOrders(orders) {
        const container = document.getElementById("guest-orders-list");
        if (!container) return;
        container.innerHTML = "";

        if (!currentUserUid) {
            container.innerHTML = `<div class="empty-cart-note">Войдите в профиль, чтобы отслеживать статусы ваших предзаказов</div>`;
            return;
        }

        if (orders.length === 0) {
            container.innerHTML = `<div class="empty-cart-note">У вас пока нет оформленных предзаказов</div>`;
            return;
        }

        orders.forEach((ord) => {
            const div = document.createElement("div");
            div.className = "guest-order-item";
            const itemsText = (ord.items || []).map((i) => `${i.name} ×${i.qty}`).join(", ");
            const isReady = ord.status === "ready";
            div.innerHTML = `
                <div class="order-top-line">
                    <span class="order-number-tag">${ord.orderNumber} &bull; ${ord.branch}</span>
                    <span class="order-status-pill${isReady ? " ready" : ""}">${mapOrderStatusRu(ord.status)}</span>
                </div>
                <div class="order-items-summary">${itemsText}</div>
                <div class="preorder-row-sub">Время: ${ord.pickupTime} &bull; К оплате: ${ord.finalPay} ₽</div>
            `;
            container.appendChild(div);
        });
    }

    const postsFeed = document.getElementById("posts-feed");
    const createPostForm = document.getElementById("create-post-form");
    const postImageInput = document.getElementById("post-image-input");
    const postImageLabelText = document.getElementById("post-image-label-text");
    const postComposerStatus = document.getElementById("post-composer-status");

    let cachedPosts = [];
    const commentsCache = {};
    const commentUnsubs = {};
    let unsubscribePosts = null;

    postImageInput.addEventListener("change", () => {
        if (postImageInput.files && postImageInput.files[0]) {
            postImageLabelText.textContent = `Выбрано: ${postImageInput.files[0].name}`;
        } else {
            postImageLabelText.textContent = "Прикрепить фото (необязательно)";
        }
    });

    createPostForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (currentUserRole !== "owner") return;

        const title = document.getElementById("post-title-input").value.trim();
        const body = document.getElementById("post-body-input").value.trim();
        if (!title || !body) return;

        postComposerStatus.textContent = "Публикуем пост...";
        try {
            let imageUrl = "";
            if (postImageInput.files && postImageInput.files[0]) {
                imageUrl = await processImageFile(postImageInput.files[0], 720, false);
            }

            await addDoc(collection(db, "posts"), {
                title: title,
                body: body,
                imageUrl: imageUrl,
                authorUid: currentUserUid,
                authorName: currentNickname,
                likes: {},
                dislikes: {},
                createdAt: new Date().toISOString()
            });

            createPostForm.reset();
            postImageLabelText.textContent = "Прикрепить фото (необязательно)";
            postComposerStatus.textContent = "Пост опубликован";
            setTimeout(() => {
                postComposerStatus.textContent = "";
            }, 2500);
        } catch (err) {
            postComposerStatus.textContent = err.message || "Не удалось опубликовать пост";
        }
    });

    function startPostsSubscription() {
        if (unsubscribePosts) return;
        const postsQuery = query(collection(db, "posts"), orderBy("createdAt", "desc"));
        unsubscribePosts = onSnapshot(postsQuery, (snapshot) => {
            const activeIds = new Set();
            cachedPosts = [];

            snapshot.forEach((docSnap) => {
                activeIds.add(docSnap.id);
                cachedPosts.push({ id: docSnap.id, ...docSnap.data() });
                ensureCommentsSubscription(docSnap.id);
            });

            Object.keys(commentUnsubs).forEach((postId) => {
                if (!activeIds.has(postId)) {
                    commentUnsubs[postId]();
                    delete commentUnsubs[postId];
                    delete commentsCache[postId];
                }
            });

            renderPostsList();
        });
    }

    function ensureCommentsSubscription(postId) {
        if (commentUnsubs[postId]) return;
        const commentsQuery = query(
            collection(db, "posts", postId, "comments"),
            orderBy("createdAt", "asc")
        );
        commentUnsubs[postId] = onSnapshot(commentsQuery, (snap) => {
            const list = [];
            snap.forEach((cDoc) => {
                list.push({ id: cDoc.id, ...cDoc.data() });
            });
            commentsCache[postId] = list;
            renderCommentsForPost(postId);
        });
    }

    async function togglePostReaction(postId, type) {
        if (!currentUserUid) {
            openModal();
            authFeedback.textContent = "Войдите в профиль, чтобы оценивать посты";
            return;
        }

        const postRef = doc(db, "posts", postId);
        try {
            await runTransaction(db, async (tx) => {
                const postSnap = await tx.get(postRef);
                if (!postSnap.exists()) return;
                const data = postSnap.data();
                const likes = { ...(data.likes || {}) };
                const dislikes = { ...(data.dislikes || {}) };

                if (type === "like") {
                    if (likes[currentUserUid]) {
                        delete likes[currentUserUid];
                    } else {
                        likes[currentUserUid] = true;
                        delete dislikes[currentUserUid];
                    }
                } else {
                    if (dislikes[currentUserUid]) {
                        delete dislikes[currentUserUid];
                    } else {
                        dislikes[currentUserUid] = true;
                        delete likes[currentUserUid];
                    }
                }

                tx.update(postRef, { likes, dislikes });
            });
        } catch (err) {
            // ignore
        }
    }

    function renderCommentsForPost(postId) {
        const listEl = document.getElementById(`comments-list-${postId}`);
        const countEl = document.getElementById(`comments-count-${postId}`);
        if (!listEl) return;

        const comments = commentsCache[postId] || [];
        if (countEl) {
            countEl.textContent = `Комментарии: ${comments.length}`;
        }

        listEl.innerHTML = "";
        comments.forEach((c) => {
            const itemEl = document.createElement("div");
            itemEl.className = "comment-item";

            const avatarEl = document.createElement("div");
            avatarEl.className = "comment-avatar";
            if (c.authorAvatar && c.authorAvatar.startsWith("data:image/")) {
                const img = document.createElement("img");
                img.src = c.authorAvatar;
                img.alt = c.authorName || "Гость";
                avatarEl.appendChild(img);
            } else {
                avatarEl.innerHTML = DEFAULT_AVATAR_SVG;
            }

            const contentEl = document.createElement("div");
            contentEl.className = "comment-content";

            const topRow = document.createElement("div");
            topRow.className = "comment-top-row";

            const metaLeft = document.createElement("div");
            const authorSpan = document.createElement("span");
            authorSpan.className = "comment-author";
            authorSpan.textContent = c.authorName || "Гость";

            const timeSpan = document.createElement("span");
            timeSpan.className = "comment-time";
            timeSpan.textContent = ` • ${formatDateRu(c.createdAt)}`;

            metaLeft.appendChild(authorSpan);
            metaLeft.appendChild(timeSpan);
            topRow.appendChild(metaLeft);

            if (currentUserRole === "owner") {
                const delBtn = document.createElement("button");
                delBtn.type = "button";
                delBtn.className = "comment-del-btn";
                delBtn.textContent = "Удалить";
                delBtn.addEventListener("click", async () => {
                    await deleteDoc(doc(db, "posts", postId, "comments", c.id));
                });
                topRow.appendChild(delBtn);
            }

            const textP = document.createElement("p");
            textP.className = "comment-text";
            textP.textContent = c.text || "";

            contentEl.appendChild(topRow);
            contentEl.appendChild(textP);

            itemEl.appendChild(avatarEl);
            itemEl.appendChild(contentEl);
            listEl.appendChild(itemEl);
        });
    }

    function renderPostsList() {
        if (!postsFeed) return;
        postsFeed.innerHTML = "";

        if (cachedPosts.length === 0) {
            const emptyBox = document.createElement("div");
            emptyBox.className = "empty-feed-msg";
            emptyBox.textContent = "Публикаций пока нет";
            postsFeed.appendChild(emptyBox);
            return;
        }

        cachedPosts.forEach((post) => {
            const article = document.createElement("article");
            article.className = "post-card";

            const header = document.createElement("div");
            header.className = "post-card-header";

            const meta = document.createElement("div");
            meta.className = "post-meta-info";

            const badge = document.createElement("span");
            badge.className = "post-brand-badge";
            badge.textContent = "Bumble Coffee";

            const titleEl = document.createElement("h3");
            titleEl.className = "post-title";
            titleEl.textContent = post.title || "";

            const dateEl = document.createElement("span");
            dateEl.className = "post-date";
            dateEl.textContent = formatDateRu(post.createdAt);

            meta.appendChild(badge);
            meta.appendChild(titleEl);
            meta.appendChild(dateEl);
            header.appendChild(meta);

            if (currentUserRole === "owner") {
                const delPostBtn = document.createElement("button");
                delPostBtn.type = "button";
                delPostBtn.className = "owner-delete-btn";
                delPostBtn.textContent = "Удалить пост";
                delPostBtn.addEventListener("click", async () => {
                    await deleteDoc(doc(db, "posts", post.id));
                });
                header.appendChild(delPostBtn);
            }

            article.appendChild(header);

            const bodyP = document.createElement("p");
            bodyP.className = "post-body-text";
            bodyP.textContent = post.body || "";
            article.appendChild(bodyP);

            if (post.imageUrl && post.imageUrl.startsWith("data:image/")) {
                const mediaWrap = document.createElement("div");
                mediaWrap.className = "post-media-wrap";
                const img = document.createElement("img");
                img.src = post.imageUrl;
                img.alt = post.title || "Bumble Coffee";
                mediaWrap.appendChild(img);
                article.appendChild(mediaWrap);
            }

            const likesMap = post.likes || {};
            const dislikesMap = post.dislikes || {};
            const likesCount = Object.keys(likesMap).length;
            const dislikesCount = Object.keys(dislikesMap).length;
            const isLiked = currentUserUid && Boolean(likesMap[currentUserUid]);
            const isDisliked = currentUserUid && Boolean(dislikesMap[currentUserUid]);

            const reactionsBar = document.createElement("div");
            reactionsBar.className = "post-reactions-bar";

            const likeBtn = document.createElement("button");
            likeBtn.type = "button";
            likeBtn.className = `reaction-btn${isLiked ? " active-like" : ""}`;
            likeBtn.innerHTML = `<span>&#128077;</span><span>${likesCount}</span>`;
            likeBtn.addEventListener("click", () => togglePostReaction(post.id, "like"));

            const dislikeBtn = document.createElement("button");
            dislikeBtn.type = "button";
            dislikeBtn.className = `reaction-btn${isDisliked ? " active-dislike" : ""}`;
            dislikeBtn.innerHTML = `<span>&#128078;</span><span>${dislikesCount}</span>`;
            dislikeBtn.addEventListener("click", () => togglePostReaction(post.id, "dislike"));

            const commentsCountTag = document.createElement("span");
            commentsCountTag.className = "comments-count-tag";
            commentsCountTag.id = `comments-count-${post.id}`;
            commentsCountTag.textContent = `Комментарии: ${(commentsCache[post.id] || []).length}`;

            reactionsBar.appendChild(likeBtn);
            reactionsBar.appendChild(dislikeBtn);
            reactionsBar.appendChild(commentsCountTag);
            article.appendChild(reactionsBar);

            const commentsSection = document.createElement("div");
            commentsSection.className = "comments-section";

            const commentsListEl = document.createElement("div");
            commentsListEl.className = "comments-list";
            commentsListEl.id = `comments-list-${post.id}`;
            commentsSection.appendChild(commentsListEl);

            const commentForm = document.createElement("form");
            commentForm.className = "comment-form";

            const commentInput = document.createElement("input");
            commentInput.type = "text";
            commentInput.className = "glass-input comment-input";
            commentInput.placeholder = currentUserUid
                ? "Написать комментарий..."
                : "Войдите в профиль, чтобы оставить комментарий";
            commentInput.maxLength = 500;

            const commentSubmitBtn = document.createElement("button");
            commentSubmitBtn.type = "submit";
            commentSubmitBtn.className = "luxury-btn comment-send-btn";
            commentSubmitBtn.innerHTML = `<span class="btn-text">Отправить</span><span class="btn-sheen"></span>`;

            const commentFeedback = document.createElement("div");
            commentFeedback.className = "comment-feedback";

            commentForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                if (!currentUserUid) {
                    openModal();
                    authFeedback.textContent = "Войдите в профиль, чтобы комментировать";
                    return;
                }

                const check = validateCommentText(commentInput.value);
                if (!check.ok) {
                    commentFeedback.textContent = check.reason;
                    return;
                }

                commentFeedback.textContent = "";
                commentSubmitBtn.disabled = true;
                try {
                    await addDoc(collection(db, "posts", post.id, "comments"), {
                        authorUid: currentUserUid,
                        authorName: currentNickname,
                        authorAvatar: currentAvatarUrl,
                        text: check.value,
                        createdAt: new Date().toISOString()
                    });
                    commentInput.value = "";
                } catch (err) {
                    commentFeedback.textContent = "Не удалось отправить комментарий";
                } finally {
                    commentSubmitBtn.disabled = false;
                }
            });

            commentForm.appendChild(commentInput);
            commentForm.appendChild(commentSubmitBtn);
            commentsSection.appendChild(commentForm);
            commentsSection.appendChild(commentFeedback);
            article.appendChild(commentsSection);

            postsFeed.appendChild(article);
            renderCommentsForPost(post.id);
        });
    }

    const canvas = document.getElementById("snow-canvas");
    const ctx = canvas.getContext("2d");

    let width = 0;
    let height = 0;
    let snowflakes = [];

    function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    class Snowflake {
        constructor(initial = false) {
            this.reset(initial);
        }

        reset(initial = false) {
            this.x = Math.random() * width;
            this.y = initial ? Math.random() * height : -15;
            this.radius = Math.random() * 2.8 + 0.8;
            this.speedY = Math.random() * 0.65 + 0.25;
            this.driftX = (Math.random() - 0.5) * 0.3;
            this.swayAmplitude = Math.random() * 1.1 + 0.3;
            this.swayFrequency = Math.random() * 0.015 + 0.005;
            this.phase = Math.random() * Math.PI * 2;
            this.opacity = Math.random() * 0.55 + 0.18;
            this.isWarmTint = Math.random() > 0.72;
        }

        update() {
            this.phase += this.swayFrequency;
            this.y += this.speedY;
            this.x += Math.sin(this.phase) * this.swayAmplitude * 0.4 + this.driftX;

            if (this.y > height + 15) {
                this.reset(false);
            }
            if (this.x > width + 20) {
                this.x = -20;
            } else if (this.x < -20) {
                this.x = width + 20;
            }
        }

        draw() {
            ctx.beginPath();
            const gradient = ctx.createRadialGradient(
                this.x,
                this.y,
                0,
                this.x,
                this.y,
                this.radius * 2.2
            );

            if (this.isWarmTint) {
                gradient.addColorStop(0, `rgba(255, 240, 205, ${this.opacity})`);
                gradient.addColorStop(0.5, `rgba(245, 214, 158, ${this.opacity * 0.45})`);
                gradient.addColorStop(1, "rgba(245, 214, 158, 0)");
            } else {
                gradient.addColorStop(0, `rgba(255, 252, 245, ${this.opacity})`);
                gradient.addColorStop(0.5, `rgba(255, 248, 235, ${this.opacity * 0.4})`);
                gradient.addColorStop(1, "rgba(255, 248, 235, 0)");
            }

            ctx.fillStyle = gradient;
            ctx.arc(this.x, this.y, this.radius * 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function initSnow() {
        resizeCanvas();
        const count = Math.min(Math.floor((width * height) / 11000), 140);
        snowflakes = [];
        for (let i = 0; i < count; i++) {
            snowflakes.push(new Snowflake(true));
        }
    }

    function animateSnow() {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < snowflakes.length; i++) {
            snowflakes[i].update();
            snowflakes[i].draw();
        }
        requestAnimationFrame(animateSnow);
    }

    initSnow();
    animateSnow();

    let resizeTimeout;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            initSnow();
        }, 150);
    });

    const revealElements = document.querySelectorAll(".reveal");
    const revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry, index) => {
                if (entry.isIntersecting) {
                    setTimeout(() => {
                        entry.target.classList.add("active");
                    }, index * 140);
                    revealObserver.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.12
        }
    );

    revealElements.forEach((el) => revealObserver.observe(el));

    const buttons = document.querySelectorAll(".luxury-btn");
    buttons.forEach((btn) => {
        btn.addEventListener("click", function (e) {
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const ripple = document.createElement("span");
            ripple.classList.add("btn-ripple");
            ripple.style.width = `${size}px`;
            ripple.style.height = `${size}px`;
            ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
            ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

            this.appendChild(ripple);
            ripple.addEventListener("animationend", () => {
                ripple.remove();
            });
        });
    });
});
