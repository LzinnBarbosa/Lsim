import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const db = getFirestore();
const auth = getAuth();

// --- CONFIGURAÇÃO DO BANCO DE DADOS DE PEÇAS ---
// Certifique-se de que os nomes dos arquivos aqui sejam IGUAIS aos da sua pasta assets
const PARTS_DATABASE = {
    head: {
        vazio: 'assets/avatar/cabeca_vazia.png',
        upgrade: 'assets/avatar/capacete_cyber.png'
    },
    torso: {
        vazio: 'assets/avatar/base_corpo.png',
        upgrade: 'assets/avatar/blindagem_cobalto.png'
    },
    arms: {
        vazio: 'assets/avatar/bracos_vazio.png',
        upgrade: 'assets/avatar/protese_haptica.png'
    }
};

// --- INICIALIZAÇÃO E MONITORAMENTO DE LOGIN ---
onAuthStateChanged(auth, async (user) => {
    if (user) {
        console.log("🎮 Sistema de RPG Conectado:", user.email);
        await carregarDadosUsuario(user.uid);
    } else {
        console.warn("Usuário não autenticado. O progresso não será salvo.");
    }
});

/**
 * Carrega XP, Créditos e a aparência do Avatar do Firebase
 */
async function carregarDadosUsuario(uid) {
    try {
        const userRef = doc(db, "usuarios", uid);
        const snap = await getDoc(userRef);

        if (snap.exists()) {
            const data = snap.data();
            atualizarHUD(data.xp || 0, data.creditos || 0);
            
            // Se houver configuração salva, aplica ao avatar
            if (data.avatarConfig) {
                Object.keys(data.avatarConfig).forEach(part => {
                    const img = document.getElementById(`layer-${part}`);
                    if (img) img.src = data.avatarConfig[part];
                });
            }
        }
    } catch (error) {
        console.error("Erro ao carregar dados do RPG:", error);
    }
}

/**
 * Atualiza o HUD (XP e Créditos)
 */
function atualizarHUD(xp, creditos) {
    const xpBar = document.querySelector('.progress-mini div');
    const creditosEl = document.getElementById('credits');
    
    // Progresso baseado em 1000 XP
    const progresso = (xp % 1000) / 10; 
    if (xpBar) xpBar.style.width = `${progresso}%`;

    if (creditosEl) {
        animateValue("credits", 0, creditos, 1500);
    }
}

/**
 * Lógica de Troca de Peças (window. para ser acessível pelo HTML)
 */
window.updatePart = function(partType) {
    console.log(`🔧 Iniciando Bio-Upgrade: ${partType}`);

    const container = document.querySelector('.avatar-container-2d');
    const layer = document.getElementById(`layer-${partType}`);

    if (!layer) {
        console.error(`Erro: Camada layer-${partType} não encontrada.`);
        return;
    }

    // 1. Efeito Visual de Glitch
    container.classList.add('glitch-active');

    // 2. Lógica de Troca
    const currentSrc = layer.getAttribute('src');
    let nextSrc = PARTS_DATABASE[partType].upgrade;

    // Se já estiver com o upgrade, volta para o vazio
    if (currentSrc.includes(PARTS_DATABASE[partType].upgrade)) {
        nextSrc = PARTS_DATABASE[partType].vazio;
    }

    // 3. Aplica a mudança com delay para o efeito visual
    setTimeout(async () => {
        layer.src = nextSrc;
        container.classList.remove('glitch-active');
        
        console.log(`✅ Bio-Upgrade de ${partType} concluído.`);

        // 4. Salva no Firebase automaticamente
        if (auth.currentUser) {
            await salvarNoFirebase(partType, nextSrc);
        }
    }, 250);
};

/**
 * Salva a peça atual no Firestore
 */
async function salvarNoFirebase(part, path) {
    const userRef = doc(db, "usuarios", auth.currentUser.uid);
    try {
        await updateDoc(userRef, {
            [`avatarConfig.${part}`]: path
        });
        console.log("💾 Aparência salva na nuvem.");
    } catch (e) {
        console.error("Erro ao salvar no Firebase:", e);
    }
}

/**
 * Auxiliar: Animação de Números
 */
function animateValue(id, start, end, duration) {
    const obj = document.getElementById(id);
    if (!obj) return;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start).toLocaleString('pt-BR');
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}