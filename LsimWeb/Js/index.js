// index.js

// 1. Importações do Firebase
        import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
        import { getFirestore, collection, getDocs, doc, getDoc, addDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
        import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

        const firebaseConfig = {
            apiKey: "AIzaSyBXLTQTpQlkRouRN80ldiuuOTXuITL5XiA",
            authDomain: "lsim-logistica.firebaseapp.com",
            projectId: "lsim-logistica",
            storageBucket: "lsim-logistica.firebasestorage.app",
            messagingSenderId: "550271861775",
            appId: "1:550271861775:web:5b6613ca6e4c9fa36a4f7a"
        };

        // Inicialização do Firebase
        const app = initializeApp(firebaseConfig);
        const db = getFirestore(app);
        const auth = getAuth(app);

        async function tentarAcesso() {
            const email = document.getElementById('user').value.trim().toLowerCase();
            const pass = document.getElementById('pass').value;

            if(!email || !pass) return alert("Preencha todos os campos!");

            try {
                const userCredential = await signInWithEmailAndPassword(auth, email, pass);
                const user = userCredential.user;

                // Checa Admin no Firestore
                const docRef = doc(db, "usuarios", email);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists() && docSnap.data().role === "admin") {
                    localStorage.setItem("userRole", "admin"); // Salva para a próxima página saber
                }
                 // --- AQUI ENTRA O REDIRECIONAMENTO ---
                 // Em vez de esconder as divs, mudamos de página:
                window.location.href = "home.html";
                                               
            } catch (error) {
                console.error("Erro no Login:", error.code);
                if(error.code === 'auth/invalid-api-key') alert("Erro de configuração: API Key inválida.");
                else if(error.code === 'auth/user-not-found') alert("Usuário não cadastrado!");
                else if(error.code === 'auth/wrong-password') alert("Senha incorreta!");
                else alert("Erro: " + error.message);
            }
        }
        async function registrarUsuario() {
            const nome = document.getElementById('reg-nome').value.trim();
            const email = document.getElementById('reg-email').value.trim().toLowerCase();
            const pass = document.getElementById('reg-pass').value;

            if(!nome || !email || !pass) return alert("Preencha todos os campos!");
            if(pass.length < 6) return alert("A senha deve ter no mínimo 6 caracteres!");

            try {
                // Criar usuário no Firebase Authentication
                const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
        
                // Salvar dados complementares no Firestore
                await setDoc(doc(db, "usuarios", email), {
                    nome: nome,
                    email: email,
                    role: "user", // Nível de acesso padrão
                    pontos: 0,
                    dataCadastro: new Date().toISOString()
                });

                alert("Conta criada com sucesso!");
                window.location.href = "home.html"; // Redireciona para a tela inicial

            } catch (error) {
                console.error("Erro no Cadastro:", error.code);
                if(error.code === 'auth/email-already-in-use') alert("Este e-mail já está em uso!");
                else alert("Erro ao cadastrar: " + error.message);
    }
}
        async function carregarProdutosFirebase() {
            const container = document.getElementById('lista-produtos');
            try {
                const querySnapshot = await getDocs(collection(db, "produtos"));
                container.innerHTML = "";
                querySnapshot.forEach((doc) => {
                    const p = doc.data();
                    container.innerHTML += `
                        <div class="card" style="margin:0; text-align:center;">
                            <i class="fa-solid ${p.icone || 'fa-microchip'} fa-3x" style="color:${p.cor_icone || '#2e7d32'};"></i><br>
                            <strong>R$ ${p.preco}</strong><br><small>${p.nome}</small>
                            <p style="font-size: 0.8em; color: #666; margin-top:5px;">${p.detalhes}</p>
                        </div>`;
                });
            } catch (e) { console.error("Erro ao carregar produtos:", e); }
        }

        async function adicionarProdutoManual() {
            const nome = prompt("Nome do produto:");
            const preco = prompt("Preço (Ex: 50.00):");
            const detalhes = prompt("Descrição:");
            
            if(nome && preco) {
                try {
                    await addDoc(collection(db, "produtos"), {
                        nome: nome,
                        preco: preco,
                        detalhes: detalhes,
                        icone: "fa-box-open",
                        cor_icone: "#ffa000"
                    });
                    alert("Cadastrado!");
                    carregarProdutosFirebase();
                } catch(e) { alert("Erro ao salvar: " + e.message); }
            }
        }

        // Exportando funções para o HTML global
        window.tentarAcesso = tentarAcesso;
        window.carregarProdutosFirebase = carregarProdutosFirebase;
        window.adicionarProdutoManual = adicionarProdutoManual;
        window.registrarUsuario = registrarUsuario;
        window.initMap = initMap;
     
        function navegar(tabId, el) {
            document.querySelectorAll('.screen').forEach(s => s.classList.remove('active-screen'));
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            document.getElementById(tabId).classList.add('active-screen');
            el.classList.add('active');
            
            if(tabId === 'screen-map' && window.mapInstance) {
                setTimeout(() => window.mapInstance.invalidateSize(), 400);
            }
            if(tabId === 'screen-store') window.carregarProdutosFirebase();
        }

        function initMap() {
            if(!window.mapInstance) {
                window.mapInstance = L.map('map').setView([-3.119, -60.021], 13);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(window.mapInstance);
                L.marker([-3.119, -60.021]).addTo(window.mapInstance).bindPopup("Você").openPopup();
            }
        }

        function adicionarPontos(v) {
            let p = document.getElementById('user-points');
            p.innerText = parseInt(p.innerText) + v;
            alert("Eco-pontos creditados!");
        }
 // --- LÓGICA DO MAPA E PROTOCOLO ---

// Esta função gerencia as ações que dependem de elementos na tela
document.addEventListener('DOMContentLoaded', () => {
    
    // Procura o botão pelo ID que configuramos no HTML
    const btnProtocolo = document.getElementById('btn-abrir-protocolo');
    const modal = document.getElementById('modal-protocolo');
    const btnFechar = document.querySelector('.close-modal');

    // 1. Abrir o Modal de Protocolo
    if (btnProtocolo && modal) {
        btnProtocolo.addEventListener('click', () => {
            modal.style.display = 'flex';
            console.log("Protocolo de coleta iniciado visualmente.");
        });
    }

    // 2. Fechar o Modal no botão (X)
    if (btnFechar && modal) {
        btnFechar.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    // 3. Fechar o Modal se clicar fora da caixa central
    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });

    // 4. Lógica de envio do formulário de coleta (Firebase)
    const formColeta = document.getElementById('form-coleta');
    if (formColeta) {
        formColeta.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            // Aqui você pode adicionar a lógica para salvar no Firestore
            // Exemplo: await addDoc(collection(db, "solicitacoes_coleta"), { ... });
            
            alert("Protocolo Enviado! Nossa equipe entrará em contato.");
            modal.style.display = 'none';
        });
    }
});