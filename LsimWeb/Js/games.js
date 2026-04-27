    import { getFirestore, doc, getDoc, updateDoc, collection, addDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
    import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

    const db = getFirestore();
    const auth = getAuth();

    // --- CONFIGURAÇÃO DO BANCO DE DADOS DE PEÇAS ---
    const PARTS_DATABASE = {
        head: { vazio: 'assets/avatar/cabeca_vazia.png', upgrade: 'assets/avatar/capacete_cyber.png' },
        torso: { vazio: 'assets/avatar/base_corpo.png', upgrade: 'assets/avatar/blindagem_cobalto.png' },
        arms: { vazio: 'assets/avatar/bracos_vazio.png', upgrade: 'assets/avatar/protese_haptica.png' }
    };

    const QUIZ_DATA = [
        { q: "Qual destes é considerado E-Lixo?", a: ["Restos de Comida", "Teclado Quebrado", "Garrafa PET"], c: 1 },
        { q: "Onde ficam metais preciosos no PC?", a: ["Placas de Circuito", "Gabinete de Ferro", "Cabos de Força"], c: 0 },
        { q: "Logística Reversa serve para:", a: ["Vender novos itens", "Recolher e reciclar produtos", "Entregar comida"], c: 1 }
    ];

    // --- SELETORES GLOBAIS ---
    const modal = document.getElementById('game-modal');
    const mountPoint = document.getElementById('game-mount-point');
    const gameTitle = document.getElementById('game-title');
    const closeBtn = document.getElementById('close-game');

    // --- INICIALIZAÇÃO E CARREGAMENTO ---
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            console.log("⚡ Sistema LSIM: Conectado como", user.email);
            await carregarDadosIniciais(user.uid);
        } else {
            console.warn("⚠️ Sistema LSIM: Nenhum usuário autenticado encontrado.");
        }
    });

    async function carregarDadosIniciais(uid) {
        try {
            const userRef = doc(db, "usuarios", uid);
            const snap = await getDoc(userRef);
            
            if (snap.exists()) {
                const data = snap.data();
                
                // Atualiza HUD com segurança
                const xpEl = document.getElementById('stat-xp');
                const credEl = document.getElementById('credits');
                if (xpEl) xpEl.innerText = data.xp || 0;
                if (credEl) credEl.innerText = data.creditos || 0;
                
                // Carrega Avatar salvo
                if (data.avatarConfig) {
                    Object.keys(data.avatarConfig).forEach(part => {
                        const img = document.getElementById(`layer-${part}`);
                        if (img) img.src = data.avatarConfig[part];
                    });
                }
            }
        } catch (error) {
            console.error("❌ Erro ao carregar dados:", error);
        }
    }

    // --- LÓGICA DE NAVEGAÇÃO DE ABAS ---
    const setupTabs = () => {
        const btnMissions = document.getElementById('tab-missions');
        const btnCustom = document.getElementById('tab-custom');
        const viewMissions = document.getElementById('missions-content');
        const viewCustom = document.getElementById('customizer-content');

        if (btnMissions && btnCustom && viewMissions && viewCustom) {
            btnMissions.addEventListener('click', () => {
                btnMissions.classList.add('active');
                btnCustom.classList.remove('active');
                viewMissions.classList.add('active');
                viewCustom.classList.remove('active');
            });

            btnCustom.addEventListener('click', () => {
                btnCustom.classList.add('active');
                btnMissions.classList.remove('active');
                viewCustom.classList.add('active');
                viewMissions.classList.remove('active');
            });
        }
    };
    setupTabs();

    // --- SISTEMA DE CUSTOMIZAÇÃO (Global para onclick no HTML) ---
    window.updatePart = async function(partType) {
        const container = document.querySelector('.avatar-container-2d');
        const layer = document.getElementById(`layer-${partType}`);
        
        if (!layer || !auth.currentUser) {
            alert("Erro: Personagem não encontrado ou usuário deslogado.");
            return;
        }

        container.classList.add('glitch-active');
        
        // Alterna entre peça de upgrade e peça vazia
        let nextSrc = layer.src.includes(PARTS_DATABASE[partType].upgrade) 
            ? PARTS_DATABASE[partType].vazio 
            : PARTS_DATABASE[partType].upgrade;

        setTimeout(async () => {
            layer.src = nextSrc;
            container.classList.remove('glitch-active');
            
            try {
                const userRef = doc(db, "usuarios", auth.currentUser.uid);
                await updateDoc(userRef, { 
                    [`avatarConfig.${partType}`]: nextSrc 
                });
            } catch (e) {
                console.error("Erro ao salvar upgrade:", e);
            }
        }, 200);
    };

    // --- MOTOR DO JOGO ---
    // Usando delegação de evento para garantir que funcione
    document.addEventListener('click', (e) => {
        if (e.target && e.target.classList.contains('launch-btn')) {
            const gameType = e.target.getAttribute('data-game');
            if (gameType === 'quiz') iniciarQuiz();
        }
    });

    function iniciarQuiz() {
        if (!modal || !mountPoint) return;
        
        modal.classList.add('active');
        gameTitle.innerText = "SISTEMA_DE_TRIAGEM_V1";
        let currentIdx = 0;
        let score = 0;

        function renderQuestion() {
            const item = QUIZ_DATA[currentIdx];
            mountPoint.innerHTML = `
                <div class="quiz-box">
                    <p class="quiz-q" style="font-size: 1.2rem; margin-bottom: 20px;">${item.q}</p>
                    <div class="opt-list" style="display:flex; flex-direction:column; gap:10px;">
                        ${item.a.map((opt, i) => `
                            <button class="btn-upgrade opt-btn" data-idx="${i}">
                                ${opt}
                            </button>
                        `).join('')}
                    </div>
                </div>`;

            mountPoint.querySelectorAll('.opt-btn').forEach(b => {
                b.onclick = () => {
                    if (parseInt(b.dataset.idx) === item.c) score++;
                    currentIdx++;
                    if (currentIdx < QUIZ_DATA.length) renderQuestion();
                    else finalizarJogo(score);
                };
            });
        }
        renderQuestion();
    }

    async function finalizarJogo(pontos) {
        mountPoint.innerHTML = `<div class="loader">SINCRONIZANDO_RECOMPENSAS...</div>`;
        const user = auth.currentUser;
        const totalQuestao = QUIZ_DATA.length;
        const ganhouTudo = pontos === totalQuestao;

        if (user && ganhouTudo) {
            try {
                const userRef = doc(db, "usuarios", user.uid);
                const snap = await getDoc(userRef);
                const userData = snap.data() || {};

                const novoXP = (userData.xp || 0) + 50;
                const novosCreditos = (userData.creditos || 0) + 20;

                await updateDoc(userRef, { xp: novoXP, creditos: novosCreditos });
                await addDoc(collection(db, "usuarios", user.uid, "historico"), {
                    descricao: "Sucesso no Quiz de Triagem",
                    data: new Date()
                });

                mountPoint.innerHTML = `
                    <div class="result-screen">
                        <h3 style="color: var(--neon-green)">MISSÃO_CONCLUÍDA</h3>
                        <p>+50 XP | +20 CRÉDITOS SINCRONIZADOS</p>
                        <button class="btn-upgrade" onclick="location.reload()" style="margin-top:20px">VOLTAR AO HUB</button>
                    </div>`;
            } catch (err) {
                console.error(err);
                mountPoint.innerHTML = `<p>Erro ao salvar recompensas.</p>`;
            }
        } else {
            mountPoint.innerHTML = `
                <div class="result-screen">
                    <h3 style="color: var(--cyber-red)">FALHA_NA_ANÁLISE</h3>
                    <p>Você acertou ${pontos}/${totalQuestao}. <br> É necessário 100% para ganhar bônus.</p>
                    <button class="btn-upgrade" onclick="location.reload()" style="margin-top:20px">TENTAR NOVAMENTE</button>
                </div>`;
        }
    }

    // Fechamento do Modal
    if (closeBtn) {
        closeBtn.onclick = () => {
            modal.classList.remove('active');
            mountPoint.innerHTML = ""; // Limpa o jogo ao fechar
        };
    }