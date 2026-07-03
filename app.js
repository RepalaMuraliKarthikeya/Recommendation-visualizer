// Recommendify Application Coordinator
const App = {
    activeType: 'movies', // 'movies' | 'music'
    selectedId: null,     // Currently selected base item ID
    weights: {},          // Feature weights adjusted by user
    
    // UI selectors
    elements: {
        btnMovies: document.getElementById('btn-mode-movies'),
        btnMusic: document.getElementById('btn-mode-music'),
        inputSearch: document.getElementById('input-search'),
        catalogList: document.getElementById('catalog-list'),
        slidersContainer: document.getElementById('sliders-container'),
        selectedTitle: document.getElementById('display-selected-title'),
        selectedGenre: document.getElementById('display-selected-genre'),
        recommendationsDeck: document.getElementById('recommendations-deck'),
        
        // Math breakdown UI
        vecAVals: document.getElementById('vec-a-vals'),
        vecBVals: document.getElementById('vec-b-vals'),
        calcDot: document.getElementById('calc-dot'),
        calcMagA: document.getElementById('calc-mag-a'),
        calcMagB: document.getElementById('calc-mag-b'),
        calcCosine: document.getElementById('calc-cosine'),
        katexFormula: document.getElementById('katex-formula')
    },

    init() {
        this.registerEvents();
        this.initLaTeX();
        
        // Boot default view
        this.switchMode('movies');
    },

    registerEvents() {
        this.elements.btnMovies.addEventListener('click', () => this.switchMode('movies'));
        this.elements.btnMusic.addEventListener('click', () => this.switchMode('music'));
        
        this.elements.inputSearch.addEventListener('input', () => this.renderCatalog());
    },

    initLaTeX() {
        // Render Cosine Similarity Equation using KaTeX
        if (window.katex && this.elements.katexFormula) {
            try {
                window.katex.render(
                    `\\text{Similarity}(A, B) = \\cos(\\theta) = \\frac{A \\cdot B}{\\|A\\| \\|B\\|} = \\frac{\\sum_{i=1}^n A_i B_i}{\\sqrt{\\sum_{i=1}^n A_i^2} \\sqrt{\\sum_{i=1}^n B_i^2}}`,
                    this.elements.katexFormula,
                    { throwOnError: false, displayMode: true }
                );
            } catch (err) {
                console.error("KaTeX failed to render: ", err);
                this.elements.katexFormula.textContent = "Similarity(A, B) = (A · B) / (||A|| ||B||)";
            }
        }
    },

    switchMode(type) {
        this.activeType = type;
        
        if (type === 'movies') {
            this.elements.btnMovies.classList.add('active');
            this.elements.btnMusic.classList.remove('active');
        } else {
            this.elements.btnMusic.classList.add('active');
            this.elements.btnMovies.classList.remove('active');
        }
        
        // Clear search input
        this.elements.inputSearch.value = "";
        
        // Initialize default weights based on features
        const features = window.Engine.getFeatures(this.activeType);
        this.weights = {};
        features.forEach(f => {
            this.weights[f] = 1.0; // Default weight multiplier
        });
        
        // Render sliders
        this.renderSliders(features);
        
        // Set default item selection
        const defaultItem = window.Engine.getDefaultItem(this.activeType);
        this.selectedId = defaultItem.id;
        
        // Render catalog sidebar
        this.renderCatalog();
        
        // Trigger calculation and draw
        this.updateRecommendations();
    },

    renderSliders(features) {
        this.elements.slidersContainer.innerHTML = '';
        
        features.forEach(f => {
            const sliderGroup = document.createElement('div');
            sliderGroup.className = 'slider-group';
            
            // Format label (capitalize)
            const labelText = f.charAt(0).toUpperCase() + f.slice(1);
            
            sliderGroup.innerHTML = `
                <label for="slider-${f}">${labelText}</label>
                <input type="range" id="slider-${f}" min="0.0" max="2.0" value="1.0" step="0.1">
                <span class="weight-val" id="val-${f}">1.0</span>
            `;
            
            // Event listener for weights adjust
            const input = sliderGroup.querySelector('input');
            const valSpan = sliderGroup.querySelector('.weight-val');
            input.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value).toFixed(1);
                valSpan.textContent = val;
                this.weights[f] = parseFloat(val);
                
                // Live recalculation on slider drag!
                this.updateRecommendations();
            });
            
            this.elements.slidersContainer.appendChild(sliderGroup);
        });
    },

    renderCatalog() {
        this.elements.catalogList.innerHTML = '';
        const searchVal = this.elements.inputSearch.value.toLowerCase();
        
        const items = window.Engine.getItems(this.activeType);
        const filtered = items.filter(item => 
            item.title.toLowerCase().includes(searchVal) ||
            item.genre.toLowerCase().includes(searchVal)
        );
        
        filtered.forEach(item => {
            const el = document.createElement('div');
            el.className = `catalog-item ${item.id === this.selectedId ? 'active' : ''}`;
            el.innerHTML = `
                <div class="catalog-item-title">${item.title}</div>
                <div class="catalog-item-genre">${item.genre}</div>
            `;
            
            el.addEventListener('click', () => {
                if (item.id === this.selectedId) return;
                
                // Update active highlight
                const activeEl = this.elements.catalogList.querySelector('.catalog-item.active');
                if (activeEl) activeEl.classList.remove('active');
                el.classList.add('active');
                
                this.selectedId = item.id;
                this.updateRecommendations();
            });
            
            this.elements.catalogList.appendChild(el);
        });
    },

    // Recalculates similarities, draws recommendations and renders network canvas
    updateRecommendations() {
        const baseItem = window.Engine.getItemById(this.activeType, this.selectedId);
        if (!baseItem) return;
        
        // Update header details
        this.elements.selectedTitle.textContent = baseItem.title;
        this.elements.selectedGenre.textContent = baseItem.genre;
        
        // Calculate recommendation lists using the weights
        const results = window.Engine.calculateRecommendations(this.activeType, baseItem, this.weights);
        
        // Render Top 5 deck cards
        this.renderDeckCards(results.slice(0, 5));
        
        // Update vector math display using the top recommendation
        if (results.length > 0) {
            this.renderMathBreakdown(baseItem, results[0]);
        }
        
        // Render network graph on HTML5 Canvas
        if (window.Visualizer) {
            window.Visualizer.drawNetwork(baseItem, results.slice(0, 8), this.activeType);
        }
    },

    renderDeckCards(recommendations) {
        this.elements.recommendationsDeck.innerHTML = '';
        
        recommendations.forEach(rec => {
            const card = document.createElement('div');
            card.className = 'rec-card glass-card';
            
            const matchPercent = Math.round(rec.similarity * 100);
            
            // Circular progress ring parameters
            const radius = 20;
            const circ = 2 * Math.PI * radius;
            const offset = circ - (rec.similarity * circ);
            
            card.innerHTML = `
                <div class="rec-progress-container">
                    <svg class="progress-circle" width="48" height="48">
                        <circle class="progress-ring-bg" cx="24" cy="24" r="${radius}"></circle>
                        <circle class="progress-ring-bar" cx="24" cy="24" r="${radius}" 
                            style="stroke-dasharray: ${circ}; stroke-dashoffset: ${offset};"></circle>
                    </svg>
                    <span class="rec-progress-val">${matchPercent}%</span>
                </div>
                <div class="rec-info">
                    <div class="rec-title" title="${rec.item.title}">${rec.item.title}</div>
                    <div class="rec-meta" title="${rec.item.genre}">${rec.item.genre}</div>
                </div>
            `;
            
            this.elements.recommendationsDeck.appendChild(card);
        });
    },

    renderMathBreakdown(baseItem, topRec) {
        const features = window.Engine.getFeatures(this.activeType);
        
        // Format vectors to show coordinate array: e.g. [0.9, 0.4, 0.2]
        const baseVecText = '[' + features.map(f => {
            const weightedVal = (baseItem.vector[f] * this.weights[f]).toFixed(2);
            return weightedVal;
        }).join(', ') + ']';
        
        const targetVecText = '[' + features.map(f => {
            const weightedVal = (topRec.item.vector[f] * this.weights[f]).toFixed(2);
            return weightedVal;
        }).join(', ') + ']';
        
        this.elements.vecAVals.textContent = baseVecText;
        this.elements.vecBVals.textContent = targetVecText;
        
        // Retrieve calculated intermediates from Engine
        const math = window.Engine.getLastCalculatedBreakdown(baseItem.id, topRec.item.id);
        
        if (math) {
            this.elements.calcDot.textContent = math.dotProduct.toFixed(4);
            this.elements.calcMagA.textContent = math.magnitudeA.toFixed(4);
            this.elements.calcMagB.textContent = math.magnitudeB.toFixed(4);
            this.elements.calcCosine.textContent = topRec.similarity.toFixed(4);
        }
    }
};

// Start when document is ready
document.addEventListener('DOMContentLoaded', () => {
    // Wait until engine is loaded to bootstrap App
    if (window.Engine) {
        App.init();
    } else {
        setTimeout(() => App.init(), 100);
    }
});

window.App = App;
