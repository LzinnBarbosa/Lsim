// Js/perfil.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBXLTQTpQlkRouRN80ldiuuOTXuITL5XiA",
    authDomain: "lsim-logistica.firebaseapp.com",
    projectId: "lsim-logistica",
    storageBucket: "lsim-logistica.firebasestorage.app",
    messagingSenderId: "550271861775",
    appId: "1:550271861775:web:5b6613ca6e4c9fa36a4f7a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- MONITORAMENTO DE AUTENTICAÇÃO ---
onAuthStateChanged(auth, async (user) => {
    const nameEl = document.getElementById('user-name');
    
    if (user) {
        // 1. SILÊNCIO VISUAL: Remove qualquer texto e esconde o elemento
        // Isso evita que apareça "IDENTIFICANDO" ou o nome do Google antes da hora
        if (nameEl) {
            nameEl.style.opacity = "0"; 
            nameEl.innerText = ""; 
        }

        preencherLayoutBase(user);
        
        // 2. BUSCA A ÚNICA VERDADE: O Firestore
        // A função sincronizarDadosCompletos agora é a única responsável por mostrar o nome
        await sincronizarDadosCompletos(user);
        
        await carregarHistorico(user.uid);
    } else {
        window.location.replace("login.html");
    }
});

function preencherLayoutBase(user) {
    const photoEl = document.getElementById('user-photo');
    if (user.photoURL && photoEl) photoEl.src = user.photoURL;
}

async function sincronizarDadosCompletos(user) {
    const nameEl = document.getElementById('user-name');
    if (!nameEl) return;

    try {
        const userRef = doc(db, "usuarios", user.uid);
        const snap = await getDoc(userRef);

        let nomeFinal = user.displayName || "OPERADOR_ATIVO";

        if (snap.exists()) {
            const data = snap.data();
            // Se houver apelido, ele substitui o nome do Google
            if (data.nickname && data.nickname.trim() !== "") {
                nomeFinal = data.nickname;
            }
            if (document.getElementById('stat-xp')) animateValue("stat-xp", 0, data.xp || 0, 1000);
            if (document.getElementById('stat-credits')) animateValue("stat-credits", 0, data.creditos || 0, 1000);
        } else {
            // Cria o registro se for a primeira vez para evitar erros de escrita futuros
            await setDoc(userRef, {
                nickname: nomeFinal,
                xp: 0,
                creditos: 0,
                email: user.email,
                createdAt: new Date()
            });
        }

        // 3. RENDERIZAÇÃO FINAL: Só aqui o nome aparece para o usuário
        nameEl.innerText = nomeFinal.toUpperCase();
        nameEl.classList.remove('fade-in');
        void nameEl.offsetWidth; 
        nameEl.classList.add('fade-in');
        nameEl.style.opacity = "1";

    } catch (error) {
        console.error("Erro na sincronização:", error);
        // Fallback seguro em caso de erro de rede
        nameEl.innerText = (user.displayName || "SISTEMA_OFFLINE").toUpperCase();
        nameEl.style.opacity = "1";
    }
}

// --- SALVAR APELIDO ---
const btnSaveNickname = document.getElementById('btn-save-nickname');
const inputNickname = document.getElementById('input-nickname');

if (btnSaveNickname) {
    btnSaveNickname.addEventListener('click', async () => {
        const novoApelido = inputNickname.value.trim();
        if (!novoApelido) return alert("Digite um novo ID!");

        const user = auth.currentUser;
        if (user) {
            try {
                const userRef = doc(db, "usuarios", user.uid);
                await setDoc(userRef, { 
                    nickname: novoApelido,
                    updatedAt: new Date()
                }, { merge: true });
                
                const nameEl = document.getElementById('user-name');
                if (nameEl) nameEl.innerText = novoApelido.toUpperCase();
                
                inputNickname.value = "";
                alert("ID do Operador atualizado!");
            } catch (e) {
                alert("Erro ao salvar: Verifique sua conexão.");
            }
        }
    });
}

// --- LOGOUT ---
const btnLogout = document.getElementById('btn-logout');
if (btnLogout) {
    btnLogout.addEventListener('click', (e) => {
        e.preventDefault();
        signOut(auth).then(() => window.location.replace("login.html"));
    });
}

// --- HISTÓRICO ---
async function carregarHistorico(uid) {
    const historyContainer = document.getElementById('history-logs');
    if (!historyContainer) return;
    try {
        const q = query(collection(db, "usuarios", uid, "historico"), orderBy("data", "desc"), limit(5));
        const querySnapshot = await getDocs(q);
        historyContainer.innerHTML = '';
        if (!querySnapshot.empty) {
            querySnapshot.forEach((docSnapshot) => {
                const log = docSnapshot.data();
                const dataFormatada = log.data ? log.data.toDate().toLocaleDateString('pt-BR') : "---";
                historyContainer.innerHTML += `
                    <div class="log-item">
                        <span class="log-date">${dataFormatada}</span>
                        <span class="log-desc">${log.descricao}</span>
                    </div>`;
            });
        } else {
            historyContainer.innerHTML = '<p style="color: #666; font-size: 0.8rem;">Nenhum registro encontrado.</p>';
        }
    } catch (e) { console.warn("Histórico pendente."); }
}

function animateValue(id, start, end, duration) {
    const obj = document.getElementById(id);
    if (!obj) return;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start).toLocaleString('pt-BR');
        if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
}
