import { auth, db } from "./firebase-config.js";
import {
    signInWithEmailAndPassword,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
    collection,
    query,
    where,
    getDocs,
    doc,
    runTransaction,
    addDoc,
    orderBy,
    limit,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
    const staffLoginSection = document.getElementById("staff-login-section");
    const baristaWorkspace = document.getElementById("barista-workspace");
    const staffLoginForm = document.getElementById("staff-login-form");
    const staffAuthFeedback = document.getElementById("staff-auth-feedback");

    let selectedGuest = null;
    let currentMode = "accrue";
    let html5QrScanner = null;
    let unsubscribeTransactions = null;

    const guestCodeInput = document.getElementById("guest-code-input");
    const findGuestBtn = document.getElementById("find-guest-btn");
    const activeGuestNameEl = document.getElementById("active-guest-name");
    const activeGuestIdEl = document.getElementById("active-guest-id");
    const activeGuestBalanceEl = document.getElementById("active-guest-balance");
    const modeTabs = document.querySelectorAll(".mode-tab");
    const amountLabel = document.getElementById("amount-label");
    const receiptAmountInput = document.getElementById("receipt-amount");
    const previewCaption = document.getElementById("preview-caption");
    const previewPoints = document.getElementById("preview-points");
    const executeOpBtn = document.getElementById("execute-op-btn");
    const executeBtnText = document.getElementById("execute-btn-text");
    const opFeedback = document.getElementById("op-feedback");
    const operationsLog = document.getElementById("operations-log");
    const branchSelect = document.getElementById("branch-select");

    onAuthStateChanged(auth, (user) => {
        if (user) {
            staffLoginSection.classList.add("hidden");
            baristaWorkspace.classList.remove("hidden");
            subscribeToOperations();
        } else {
            staffLoginSection.classList.remove("hidden");
            baristaWorkspace.classList.add("hidden");
            if (unsubscribeTransactions) {
                unsubscribeTransactions();
                unsubscribeTransactions = null;
            }
        }
    });

    staffLoginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        staffAuthFeedback.textContent = "Проверяем доступ...";
        const email = document.getElementById("staff-email").value.trim();
        const password = document.getElementById("staff-password").value;

        try {
            await signInWithEmailAndPassword(auth, email, password);
            staffAuthFeedback.textContent = "";
            staffLoginForm.reset();
        } catch (error) {
            staffAuthFeedback.textContent = "Неверный логин или пароль сотрудника";
        }
    });

    function subscribeToOperations() {
        if (unsubscribeTransactions) {
            unsubscribeTransactions();
        }
        const txQuery = query(
            collection(db, "transactions"),
            orderBy("createdAt", "desc"),
            limit(8)
        );
        unsubscribeTransactions = onSnapshot(txQuery, (snapshot) => {
            operationsLog.innerHTML = "";
            if (snapshot.empty) {
                const emptyLi = document.createElement("li");
                emptyLi.textContent = "Операций пока нет";
                operationsLog.appendChild(emptyLi);
                return;
            }
            snapshot.forEach((docSnap) => {
                const item = docSnap.data();
                const li = document.createElement("li");
                const leftSpan = document.createElement("span");
                leftSpan.textContent = `${item.branch} • ${item.guestCode}`;
                const rightSpan = document.createElement("strong");
                rightSpan.textContent = item.deltaText;
                li.appendChild(leftSpan);
                li.appendChild(rightSpan);
                operationsLog.appendChild(li);
            });
        });
    }

    async function findGuestByCode(rawCode) {
        const normalized = rawCode.trim().toUpperCase();
        if (!normalized) {
            return;
        }
        opFeedback.textContent = "Поиск профиля в базе...";

        try {
            const q = query(
                collection(db, "profiles"),
                where("guestCode", "==", normalized)
            );
            const snap = await getDocs(q);

            if (snap.empty) {
                selectedGuest = null;
                activeGuestNameEl.textContent = "Не найден";
                activeGuestIdEl.textContent = normalized;
                activeGuestBalanceEl.textContent = "0 баллов";
                opFeedback.textContent = `Профиль ${normalized} не найден в базе`;
                return;
            }

            const docSnap = snap.docs[0];
            const data = docSnap.data();
            selectedGuest = {
                docId: docSnap.id,
                name: data.name || "Гость",
                guestCode: data.guestCode,
                balance: Number(data.balance) || 0
            };

            guestCodeInput.value = selectedGuest.guestCode;
            activeGuestNameEl.textContent = selectedGuest.name;
            activeGuestIdEl.textContent = selectedGuest.guestCode;
            activeGuestBalanceEl.textContent = `${selectedGuest.balance} баллов`;
            opFeedback.textContent = `Гость ${selectedGuest.name} (${selectedGuest.guestCode}) найден`;
            updatePreview();
        } catch (error) {
            opFeedback.textContent = "Ошибка поиска профиля";
        }
    }

    function updatePreview() {
        const rawVal = parseFloat(receiptAmountInput.value);
        const amount = Number.isFinite(rawVal) && rawVal > 0 ? Math.floor(rawVal) : 0;

        if (currentMode === "accrue") {
            const earned = Math.floor(amount * 0.05);
            previewCaption.textContent = "Будет начислено (5%):";
            previewPoints.textContent = `+${earned} баллов`;
        } else {
            previewCaption.textContent = "Будет списано (1 = 1 ₽):";
            previewPoints.textContent = `-${amount} баллов`;
        }
    }

    findGuestBtn.addEventListener("click", () => {
        findGuestByCode(guestCodeInput.value);
    });

    guestCodeInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            findGuestByCode(guestCodeInput.value);
        }
    });

    modeTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            modeTabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            currentMode = tab.dataset.mode;

            if (currentMode === "accrue") {
                amountLabel.textContent = "Сумма чека (₽)";
                receiptAmountInput.placeholder = "500";
                executeBtnText.textContent = "Подтвердить начисление";
            } else {
                amountLabel.textContent = "Сумма оплаты баллами (₽)";
                receiptAmountInput.placeholder = "250";
                executeBtnText.textContent = "Списать баллы (100% чека)";
            }
            updatePreview();
        });
    });

    receiptAmountInput.addEventListener("input", updatePreview);

    executeOpBtn.addEventListener("click", async () => {
        if (!selectedGuest) {
            opFeedback.textContent = "Сначала отсканируйте QR или найдите код гостя";
            return;
        }

        const rawVal = parseFloat(receiptAmountInput.value);
        const amount = Number.isFinite(rawVal) && rawVal > 0 ? Math.floor(rawVal) : 0;
        if (amount <= 0) {
            opFeedback.textContent = "Введите корректную сумму чека";
            return;
        }

        const branchName = branchSelect.value;
        const profileRef = doc(db, "profiles", selectedGuest.docId);
        executeOpBtn.disabled = true;
        opFeedback.textContent = "Выполняем операцию...";

        try {
            let newBalance = 0;
            let deltaText = "";
            let successMessage = "";

            await runTransaction(db, async (transaction) => {
                const sfDoc = await transaction.get(profileRef);
                if (!sfDoc.exists()) {
                    throw new Error("Профиль не найден");
                }
                const currentBalance = Number(sfDoc.data().balance) || 0;

                if (currentMode === "accrue") {
                    const earned = Math.floor(amount * 0.05);
                    if (earned <= 0) {
                        throw new Error("Сумма чека слишком мала для начисления");
                    }
                    newBalance = currentBalance + earned;
                    deltaText = `+${earned} Б (чек ${amount} ₽)`;
                    successMessage = `Начислено +${earned} баллов (5% от ${amount} ₽)`;
                } else {
                    if (amount > currentBalance) {
                        throw new Error(`Недостаточно баллов. Доступно: ${currentBalance}`);
                    }
                    newBalance = currentBalance - amount;
                    deltaText = `-${amount} Б (оплата чека)`;
                    successMessage = `Списано ${amount} баллов в счёт оплаты чека`;
                }

                transaction.update(profileRef, { balance: newBalance });
            });

            await addDoc(collection(db, "transactions"), {
                guestUid: selectedGuest.docId,
                guestCode: selectedGuest.guestCode,
                branch: branchName,
                mode: currentMode,
                receiptAmount: amount,
                deltaText: deltaText,
                staffEmail: auth.currentUser ? auth.currentUser.email : "staff",
                createdAt: new Date().toISOString()
            });

            selectedGuest.balance = newBalance;
            activeGuestBalanceEl.textContent = `${newBalance} баллов`;
            opFeedback.textContent = successMessage;
            receiptAmountInput.value = "";
            updatePreview();
        } catch (error) {
            opFeedback.textContent = error.message || "Ошибка при проведении операции";
        } finally {
            executeOpBtn.disabled = false;
        }
    });

    const startScanBtn = document.getElementById("start-scan-btn");
    const stopScanBtn = document.getElementById("stop-scan-btn");

    startScanBtn.addEventListener("click", () => {
        if (typeof Html5Qrcode === "undefined") {
            opFeedback.textContent = "Модуль камеры недоступен, используйте ручной ввод";
            return;
        }
        html5QrScanner = new Html5Qrcode("qr-reader");
        startScanBtn.classList.add("hidden");
        stopScanBtn.classList.remove("hidden");

        html5QrScanner
            .start(
                { facingMode: "environment" },
                { fps: 10, qrbox: { width: 200, height: 200 } },
                (decodedText) => {
                    findGuestByCode(decodedText);
                    stopScanner();
                }
            )
            .catch(() => {
                opFeedback.textContent = "Нет доступа к камере — введите код гостя вручную";
                startScanBtn.classList.remove("hidden");
                stopScanBtn.classList.add("hidden");
            });
    });

    function stopScanner() {
        if (html5QrScanner) {
            html5QrScanner
                .stop()
                .then(() => {
                    html5QrScanner.clear();
                    html5QrScanner = null;
                })
                .catch(() => {});
        }
        stopScanBtn.classList.add("hidden");
        startScanBtn.classList.remove("hidden");
    }

    stopScanBtn.addEventListener("click", stopScanner);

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
            this.radius = Math.random() * 2.5 + 0.8;
            this.speedY = Math.random() * 0.6 + 0.25;
            this.driftX = (Math.random() - 0.5) * 0.25;
            this.swayAmplitude = Math.random() * 1 + 0.3;
            this.swayFrequency = Math.random() * 0.015 + 0.005;
            this.phase = Math.random() * Math.PI * 2;
            this.opacity = Math.random() * 0.5 + 0.18;
        }

        update() {
            this.phase += this.swayFrequency;
            this.y += this.speedY;
            this.x += Math.sin(this.phase) * this.swayAmplitude * 0.4 + this.driftX;
            if (this.y > height + 15) {
                this.reset(false);
            }
        }

        draw() {
            ctx.beginPath();
            ctx.fillStyle = `rgba(255, 248, 235, ${this.opacity})`;
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function initSnow() {
        resizeCanvas();
        const count = Math.min(Math.floor((width * height) / 13000), 110);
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
    window.addEventListener("resize", initSnow);
});
