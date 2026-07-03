# Recommendify — Vector Recommendation Engine Visualizer

[![HTML5](https://img.shields.us/badge/HTML5-orange?style=for-the-badge&logo=html5&logoColor=white)](https://html.spec.whatwg.org/)
[![CSS3](https://img.shields.us/badge/CSS3-blue?style=for-the-badge&logo=css3&logoColor=white)](https://www.w3.org/Style/CSS/)
[![JavaScript](https://img.shields.us/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License: MIT](https://img.shields.us/badge/License-MIT-purple.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

**Recommendify** is a premium, interactive single-page application that visualizes the underlying mathematics of modern recommendation algorithms (such as Content-Based Filtering and Vector Space Cosine Similarity). Built with Vanilla HTML5, CSS3, and JavaScript, it features a glassmorphic dashboard, real-time vector calculations, KaTeX-rendered equations, and an interactive physics-simulated node network.

---

## 📐 Algorithmic Concept: Cosine Similarity in Vector Space

In content-based recommendation engines, items are represented as $n$-dimensional vectors where each dimension corresponds to an attribute score (e.g. *Action*, *Sci-Fi*, *Comedy* for movies, or *Energy*, *Acousticness*, *Tempo* for music).

To calculate the match strength between a selected base item (Vector $A$) and a candidate item (Vector $B$), Recommendify computes the **Cosine Similarity**:

$$\text{Similarity}(A, B) = \cos(\theta) = \frac{A \cdot B}{\|A\| \|B\|} = \frac{\sum_{i=1}^n A_i B_i}{\sqrt{\sum_{i=1}^n A_i^2} \sqrt{\sum_{i=1}^n B_i^2}}$$

### Dynamic Weight Dimension Modulation
When users adjust weight sliders in the control center, a weight factor $w_i$ is multiplied to each feature coordinate prior to the dot product and magnitude calculations:

$$A_{weighted, i} = A_i \cdot w_i \qquad \text{and} \qquad B_{weighted, i} = B_i \cdot w_i$$

This dynamically warps the vector space, prioritising dimensions corresponding to user preferences and causing recommendation matches to shift in real time.

---

## Key Features

### 1. Dual-Catalog Databases
*   **Cinematic Movie Database**: Features 10 popular films categorized by Action, Adventure, Comedy, Sci-Fi, Romance, and Drama dimensions.
*   **Acoustic Music Database**: Features 10 classic tracks mapped across Energy, Danceability, Acousticness, Tempo, Vocal Presence, and Instrumentalness.

### 2. Spring Physics Node Link Visualizer
*   Drawn dynamically on an **HTML5 Canvas**.
*   **Interactive Node Attraction**:
    *   The selected base item acts as the central attractor node.
    *   Outer recommended items orbit around it.
    *   **Distance = Similarity**: The orbit radius is inversely proportional to similarity. High similarity matches float closely; weaker matches are repelled.
*   **Hover Physics**: Hovering over a node increases its size and activates an attraction drift toward the mouse cursor.
*   **Connecting Link Opacities**: Connection link line weight and opacity glow are scaled directly to the calculated Cosine value.

### 3. Step-by-Step Mathematical Breakdowns
*   Displays the raw weighted vector coordinate arrays for both items: e.g. `[0.90, 0.70, 0.10, 0.00]`.
*   Shows live calculated outputs for the **Dot Product ($A \cdot B$)**, **Magnitude of A ($\|A\|$)**, **Magnitude of B ($\|B\|$)**, and the final similarity percentage.

---

## File Structure

```text
Recommendify/
├── index.html           # Structured dashboard layouts & KaTeX loading
├── styles.css           # Glassmorphism panels, sliders and progress rings
├── app.js               # Coordinator, tab manager & slider handlers
└── js/
    ├── engine.js        # Item databases and Cosine Similarity math logic
    └── visualizer.js    # Canvas node-link draw loops & physics calculations
```

---

## Local Setup

### Option A: Open directly
Open `index.html` in any modern web browser.

### Option B: Deploy to GitHub Pages (Increase GitHub Visibility)
1.  Go to your repository settings on GitHub.
2.  Navigate to the **Pages** tab.
3.  Set the Source to **Deploy from a branch**.
4.  Choose the `main` branch and folder `/ (root)` and click **Save**.
5.  Within a few minutes, your recommendation visualizer will be live online!

---

## License
This project is open-source under the [MIT License](LICENSE).
