// Js/mapa.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyBXLTQTpQlkRouRN80ldiuuOTXuITL5XiA",
    authDomain: "lsim-logistica.firebaseapp.com",
    projectId: "lsim-logistica",
    storageBucket: "lsim-logistica.firebasestorage.app",
    messagingSenderId: "550271861775",
    appId: "1:550271861775:web:5b6613ca6e4c9fa36a4f7a"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// 1. Inicialização do Mapa
export function initMap() {
    if (!window.mapInstance) {
        // Inicializa o mapa (ainda sem o ponto final)
        window.mapInstance = L.map('map').setView([-3.119, -60.021], 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(window.mapInstance);

        // TENTA PEGAR O GPS
        window.mapInstance.locate({setView: true, maxZoom: 16});

        // Quando encontrar a pessoa:
        window.mapInstance.on('locationfound', (e) => {
            L.marker(e.latlng).addTo(window.mapInstance)
                .bindPopup("Você está aqui!").openPopup();
            
            // DICA: Opcionalmente já preencher o input com "Minha Localização"
            document.getElementById('address-input').value = "Minha Localização Atual";
        });

        // Se falhar (GPS desligado ou negado):
        window.mapInstance.on('locationerror', () => {
            alert("Não conseguimos acessar sua localização. Usando ponto padrão.");
            L.marker([-3.119, -60.021]).addTo(window.mapInstance).bindPopup("Ponto Padrão (Manaus)");
        });
    }
}
window.initMap = initMap;

// 2. Função Principal de Eventos
const setupApp = () => {
    console.log("Sistema de Mapa e Modal Inicializado");

    // --- BUSCA DE ENDEREÇO ---
    const searchBtn = document.getElementById('search-button');
    const addressInput = document.getElementById('address-input');

    if (searchBtn && addressInput) {
        searchBtn.addEventListener('click', async () => {
            const query = addressInput.value.trim();
            if (!query) return;
            try {
                const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
                const data = await response.json();
                if (data.length > 0) {
                    const { lat, lon } = data[0];
                    window.mapInstance.setView([lat, lon], 16);
                    L.marker([lat, lon]).addTo(window.mapInstance).bindPopup(query).openPopup();
                }
            } catch (e) { console.error("Erro na busca:", e); }
        });
    }

    // --- LÓGICA DO MODAL ---
    const btnProtocolo = document.getElementById('btn-abrir-protocolo');
    const modal = document.getElementById('modal-protocolo');
    const btnFechar = document.querySelector('.close-modal');
    const formColeta = document.getElementById('form-coleta');

    if (btnProtocolo && modal) {
        btnProtocolo.addEventListener('click', (e) => {
            e.preventDefault();
            modal.style.display = 'flex'; // Força a exibição
        });
    }

    if (btnFechar) {
        btnFechar.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });

    // Envio do formulário para o Firebase
    if (formColeta) {
        formColeta.addEventListener('submit', async (e) => {
            e.preventDefault();

        // Pegando os valores dos inputs do formulário
        const hardware = formColeta.querySelector('input[type="text"]').value;
        const dataHora = formColeta.querySelector('input[type="datetime-local"]').value;
        
        // CAPTURANDO O ENDEREÇO DA BARRA DE BUSCA DO MAPA
        const enderecoBusca = document.getElementById('address-input').value;
        
        const usuarioEmail = auth.currentUser ? auth.currentUser.email : "Anônimo";

        // Validação simples: não deixa enviar sem endereço
        if (!enderecoBusca || enderecoBusca.trim() === "") {
            alert("Por favor, informe e localize o endereço no mapa antes de confirmar!");
            return;
        }

        try {
            // ENVIANDO PARA O FIRESTORE
            await addDoc(collection(db, "protocolos_coleta"), {
                item: hardware,
                agendamento: dataHora,
                endereco: enderecoBusca, // <--- O endereço agora vai aqui!
                solicitante: usuarioEmail,
                status: "Pendente",
                dataSolicitacao: new Date().toISOString()
            });

            alert("PROTOCOLO ENVIADO! Retirada agendada em: " + enderecoBusca);
            
            // Fecha o modal e limpa
            const modal = document.getElementById('modal-protocolo');
            if(modal) modal.style.display = 'none';
            formColeta.reset(); 

        } catch (error) {
            console.error("Erro ao salvar protocolo:", error);
            alert("Falha ao enviar: " + error.message);
        }
    });
}
    }
// 3. Garante a execução
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupApp);
} else {
    setupApp();
}