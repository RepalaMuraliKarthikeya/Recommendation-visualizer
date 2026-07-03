// Recommendify Similarity Engine
const Engine = {
    // Database catalogs
    movies: [
        {
            id: 'm1',
            title: 'Inception',
            genre: 'Sci-Fi • Thriller • Action',
            vector: { action: 0.8, adventure: 0.7, comedy: 0.1, scifi: 1.0, romance: 0.2, drama: 0.6 }
        },
        {
            id: 'm2',
            title: 'The Dark Knight',
            genre: 'Action • Crime • Drama',
            vector: { action: 1.0, adventure: 0.6, comedy: 0.1, scifi: 0.2, romance: 0.1, drama: 0.9 }
        },
        {
            id: 'm3',
            title: 'The Notebook',
            genre: 'Romance • Drama',
            vector: { action: 0.0, adventure: 0.1, comedy: 0.2, scifi: 0.0, romance: 1.0, drama: 0.8 }
        },
        {
            id: 'm4',
            title: 'Superbad',
            genre: 'Comedy',
            vector: { action: 0.1, adventure: 0.2, comedy: 1.0, scifi: 0.0, romance: 0.4, drama: 0.3 }
        },
        {
            id: 'm5',
            title: 'Interstellar',
            genre: 'Sci-Fi • Adventure • Drama',
            vector: { action: 0.4, adventure: 0.9, comedy: 0.1, scifi: 1.0, romance: 0.3, drama: 0.8 }
        },
        {
            id: 'm6',
            title: 'Avatar',
            genre: 'Sci-Fi • Action • Adventure',
            vector: { action: 0.9, adventure: 1.0, comedy: 0.1, scifi: 0.9, romance: 0.5, drama: 0.4 }
        },
        {
            id: 'm7',
            title: 'La La Land',
            genre: 'Romance • Drama • Musical',
            vector: { action: 0.1, adventure: 0.3, comedy: 0.5, scifi: 0.0, romance: 0.9, drama: 0.7 }
        },
        {
            id: 'm8',
            title: 'The Hangover',
            genre: 'Comedy',
            vector: { action: 0.2, adventure: 0.4, comedy: 1.0, scifi: 0.0, romance: 0.2, drama: 0.1 }
        },
        {
            id: 'm9',
            title: 'Gladiator',
            genre: 'Action • Drama • History',
            vector: { action: 0.9, adventure: 0.7, comedy: 0.0, scifi: 0.0, romance: 0.3, drama: 0.9 }
        },
        {
            id: 'm10',
            title: 'Pulp Fiction',
            genre: 'Crime • Thriller • Drama',
            vector: { action: 0.7, adventure: 0.3, comedy: 0.6, scifi: 0.0, romance: 0.2, drama: 0.8 }
        }
    ],
    
    music: [
        {
            id: 's1',
            title: 'Bohemian Rhapsody',
            genre: 'Rock • Opera',
            vector: { energy: 0.8, danceability: 0.4, acousticness: 0.3, tempo: 0.6, vocalPresence: 0.9, instrumentalness: 0.2 }
        },
        {
            id: 's2',
            title: 'Blinding Lights',
            genre: 'Synth-Pop • Dance',
            vector: { energy: 0.9, danceability: 0.8, acousticness: 0.1, tempo: 0.8, vocalPresence: 0.7, instrumentalness: 0.1 }
        },
        {
            id: 's3',
            title: 'Shape of You',
            genre: 'Pop • Reggae-Pop',
            vector: { energy: 0.7, danceability: 0.9, acousticness: 0.2, tempo: 0.5, vocalPresence: 0.8, instrumentalness: 0.0 }
        },
        {
            id: 's4',
            title: 'Someone Like You',
            genre: 'Soul • Piano Ballad',
            vector: { energy: 0.3, danceability: 0.3, acousticness: 0.9, tempo: 0.3, vocalPresence: 0.9, instrumentalness: 0.1 }
        },
        {
            id: 's5',
            title: 'Hotel California',
            genre: 'Classic Rock',
            vector: { energy: 0.7, danceability: 0.5, acousticness: 0.2, tempo: 0.5, vocalPresence: 0.8, instrumentalness: 0.4 }
        },
        {
            id: 's6',
            title: 'Billie Jean',
            genre: 'Funk • Pop • Dance',
            vector: { energy: 0.8, danceability: 0.9, acousticness: 0.1, tempo: 0.6, vocalPresence: 0.8, instrumentalness: 0.2 }
        },
        {
            id: 's7',
            title: 'Take Five',
            genre: 'Cool Jazz',
            vector: { energy: 0.4, danceability: 0.6, acousticness: 0.5, tempo: 0.7, vocalPresence: 0.1, instrumentalness: 0.9 }
        },
        {
            id: 's8',
            title: "Stayin' Alive",
            genre: 'Disco • Pop',
            vector: { energy: 0.8, danceability: 0.9, acousticness: 0.1, tempo: 0.5, vocalPresence: 0.7, instrumentalness: 0.1 }
        },
        {
            id: 's9',
            title: 'Bad Guy',
            genre: 'Electropop • Dark Pop',
            vector: { energy: 0.5, danceability: 0.8, acousticness: 0.4, tempo: 0.6, vocalPresence: 0.8, instrumentalness: 0.3 }
        },
        {
            id: 's10',
            title: 'Clair de Lune',
            genre: 'Classical • Impressionist',
            vector: { energy: 0.1, danceability: 0.2, acousticness: 0.9, tempo: 0.2, vocalPresence: 0.0, instrumentalness: 0.9 }
        }
    ],

    // Cache to store details of last calculated pair for math overlay
    lastCalculatedBreakdown: {},

    // Metadata helpers
    getFeatures(type) {
        if (type === 'movies') {
            return ['action', 'adventure', 'comedy', 'scifi', 'romance', 'drama'];
        } else {
            return ['energy', 'danceability', 'acousticness', 'tempo', 'vocalPresence', 'instrumentalness'];
        }
    },

    getItems(type) {
        return this[type] || [];
    },

    getItemById(type, id) {
        return this.getItems(type).find(item => item.id === id);
    },

    getDefaultItem(type) {
        return this.getItems(type)[0];
    },

    // COSINE SIMILARITY ENGINE
    calculateRecommendations(type, baseItem, weights) {
        const items = this.getItems(type);
        const features = this.getFeatures(type);
        const recommendations = [];
        
        // Loop and compare baseItem to all other items in catalog
        items.forEach(comparedItem => {
            if (comparedItem.id === baseItem.id) return;
            
            // 1. Calculate Dot Product and Magnitudes of Weighted Vectors
            let dotProduct = 0;
            let magnitudeSqA = 0;
            let magnitudeSqB = 0;
            
            features.forEach(f => {
                const w = weights[f] !== undefined ? weights[f] : 1.0;
                
                // Weight the coordinate values
                const valA = baseItem.vector[f] * w;
                const valB = comparedItem.vector[f] * w;
                
                dotProduct += valA * valB;
                magnitudeSqA += valA * valA;
                magnitudeSqB += valB * valB;
            });
            
            const magnitudeA = Math.sqrt(magnitudeSqA);
            const magnitudeB = Math.sqrt(magnitudeSqB);
            
            // 2. Compute Cosine Similarity
            let similarity = 0;
            if (magnitudeA > 0 && magnitudeB > 0) {
                similarity = dotProduct / (magnitudeA * magnitudeB);
            }
            
            // Prevent negative values due to floating point inaccuracies
            similarity = Math.max(0, Math.min(1, similarity));
            
            // 3. Cache calculations for UI math inspector
            const cacheKey = `${baseItem.id}_${comparedItem.id}`;
            this.lastCalculatedBreakdown[cacheKey] = {
                dotProduct,
                magnitudeA,
                magnitudeB,
                similarity
            };
            
            recommendations.push({
                item: comparedItem,
                similarity: similarity
            });
        });
        
        // Sort by similarity score descending
        recommendations.sort((a, b) => b.similarity - a.similarity);
        
        return recommendations;
    },

    getLastCalculatedBreakdown(baseId, comparedId) {
        const key = `${baseId}_${comparedId}`;
        return this.lastCalculatedBreakdown[key] || null;
    }
};

window.Engine = Engine;
