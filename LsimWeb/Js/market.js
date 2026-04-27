// --- 1. DADOS DOS PRODUTOS ---
const ITEMS_MOCK = [
    { id: 1, title: "Placa mãe Queimada", price: 50, cat: "sucata", icon: "fa-microchip", loc: "Distrito Industrial" },
    { id: 2, title: "Processador Quântico", price: 1200, cat: "processadores", icon: "fa-memory", loc: "Setor Alfa" },
    { id: 3, title: "Fonte de Energia 500W", price: 200, cat: "hardware", icon: "fa-bolt", loc: "Zona Periférica" },
    { id: 4, title: "Cobre Puro (1kg)", price: 80, cat: "sucata", icon: "fa-plug", loc: "Distrito Industrial" },
    { id: 5, title: "Chip de IA Antigo", price: 450, cat: "memorias", icon: "fa-brain", loc: "Setor Alfa" },
    { id: 6, title: "Placa de Vídeo RTX 9000", price: 8500, cat: "gpu", icon: "fa-vr-cardboard", loc: "Centro Tecnológico" }
];

// --- 2. SELETORES ---
const grid = document.getElementById('productsGrid');
const searchInput = document.getElementById('searchInput');
const priceRange = document.getElementById('priceRange');
const priceValue = document.getElementById('priceValue');
// Seleciona todos os checkboxes de categoria
const catCheckboxes = document.querySelectorAll('.cat-filter');

// --- 3. FUNÇÃO DE NORMALIZAÇÃO (CORREÇÃO PARA ACENTOS E ERROS) ---
// Transforma "Vídeo" em "video" e ignora erros de digitação leves
function normalizar(texto) {
    return texto
        .toLowerCase()
        .normalize("NFD") // Decompõe caracteres acentuados
        .replace(/[\u0300-\u036f]/g, "") // Remove os acentos
        .trim();
}

// --- 4. FUNÇÃO DE RENDERIZAÇÃO ---
function renderItems(productsList) {
    grid.innerHTML = ""; 

    if (productsList.length === 0) {
        grid.innerHTML = `
            <div class="no-results" style="grid-column: 1/-1; text-align: center; padding: 50px; color: var(--cyber-red);">
                <i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem;"></i>
                <p style="margin-top: 10px;">NENHUM_ITEM_ENCONTRADO_NA_REDE</p>
            </div>`;
        return;
    }

    productsList.forEach(item => {
        const card = document.createElement('article');
        card.className = 'item-card';
        card.innerHTML = `
            <div class="item-image">
                <i class="fa-solid ${item.icon}"></i>
            </div>
            <div class="item-content">
                <p class="item-price">${item.price.toLocaleString()} CR</p>
                <p class="item-title">${item.title}</p>
                <p class="item-location"><i class="fa-solid fa-location-dot"></i> ${item.loc}</p>
            </div>
        `;
        
        card.addEventListener('click', () => {
            alert(`CONEXÃO ESTABELECIDA:\nProduto: ${item.title}\nCusto: ${item.price} CR`);
        });

        grid.appendChild(card);
    });
}

// --- 5. FUNÇÃO DE FILTRO MESTRE (BUSCA + PREÇO + CATEGORIA) ---
function applyFilters() {
    const term = normalizar(searchInput.value);
    const maxPrice = parseInt(priceRange.value);
    
    // Pega as categorias selecionadas
    const activeCats = Array.from(catCheckboxes)
        .filter(i => i.checked)
        .map(i => i.value);

    // Atualiza o HUD de preço
    if (priceValue) {
        priceValue.innerText = maxPrice.toLocaleString('pt-BR');
    }

    const filtered = ITEMS_MOCK.filter(item => {
        const titleNorm = normalizar(item.title);
        
        // Regra 1: Nome (agora normalizado)
        const matchesName = titleNorm.includes(term);
        
        // Regra 2: Preço
        const matchesPrice = item.price <= maxPrice;
        
        // Regra 3: Categoria (Se nenhuma estiver marcada, mostra todas)
        const matchesCat = activeCats.length === 0 || activeCats.includes(item.cat);

        return matchesName && matchesPrice && matchesCat;
    });

    renderItems(filtered);
}

// --- 6. EVENTOS ---
searchInput.addEventListener('input', applyFilters);
priceRange.addEventListener('input', applyFilters);

// Adiciona evento em cada checkbox
catCheckboxes.forEach(box => {
    box.addEventListener('change', applyFilters);
});

// --- 7. INICIALIZAÇÃO ---
renderItems(ITEMS_MOCK);
console.log("✅ Sistema de Marketplace Normalizado e Sincronizado.");