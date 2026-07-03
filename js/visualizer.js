// Recommendify Canvas Visualizer (Spring Physics Node Network)
const Visualizer = {
    canvas: document.getElementById('visualizer-canvas'),
    ctx: null,
    
    // Physics constants
    spring: 0.08,
    damping: 0.75,
    maxOrbitRadius: 180,
    minOrbitRadius: 80,
    
    // Nodes state
    centerNode: null,
    outerNodes: [],
    
    // Mouse hover tracking
    mouse: { x: 0, y: 0, hoveredNode: null },
    
    // Animation ID
    animationFrameId: null,
    activeType: 'movies',

    init() {
        this.ctx = this.canvas.getContext('2d');
        
        // Handle resizing
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Register mousemove to support hover physics
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseleave', () => this.handleMouseLeave());
        
        // Start animation render loop
        this.startLoop();
    },

    resizeCanvas() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
    },

    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - rect.left;
        this.mouse.y = e.clientY - rect.top;
        
        // Detect hover over nodes
        let foundHover = null;
        
        // Check outer nodes
        for (let node of this.outerNodes) {
            const dx = node.x - this.mouse.x;
            const dy = node.y - this.mouse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < node.radius + 6) {
                foundHover = node;
                break;
            }
        }
        
        // Check center node
        if (!foundHover && this.centerNode) {
            const dx = this.centerNode.x - this.mouse.x;
            const dy = this.centerNode.y - this.mouse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < this.centerNode.radius + 6) {
                foundHover = this.centerNode;
            }
        }
        
        this.mouse.hoveredNode = foundHover;
        
        // Set cursor pointer on hover
        this.canvas.style.cursor = foundHover ? 'pointer' : 'default';
    },

    handleMouseLeave() {
        this.mouse.hoveredNode = null;
        this.canvas.style.cursor = 'default';
    },

    // Set up nodes whenever selections or weights change
    drawNetwork(baseItem, recommendations, type) {
        this.activeType = type;
        
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        // 1. Setup/Update Center Node
        if (!this.centerNode) {
            this.centerNode = {
                x: centerX,
                y: centerY,
                vx: 0,
                vy: 0,
                radius: 28,
                title: baseItem.title,
                isCenter: true
            };
        } else {
            this.centerNode.title = baseItem.title;
            // Snaps center node gently back to actual center if canvas resized
            this.centerNode.targetX = centerX;
            this.centerNode.targetY = centerY;
        }

        // 2. Setup Outer Nodes with Spring Physics Targets
        const count = recommendations.length;
        const newOuterNodes = [];
        
        recommendations.forEach((rec, idx) => {
            // Find if node already exists to preserve position velocity
            const existing = this.outerNodes.find(n => n.id === rec.item.id);
            
            // Calculate orbital details
            // Higher similarity = closer to center (smaller orbit radius)
            const similarity = rec.similarity;
            const orbitRadius = this.minOrbitRadius + (1.05 - similarity) * (this.maxOrbitRadius - this.minOrbitRadius);
            
            // Distribute angles evenly
            const angle = (idx * 2 * Math.PI) / count - Math.PI / 2;
            
            const targetX = centerX + Math.cos(angle) * orbitRadius;
            const targetY = centerY + Math.sin(angle) * orbitRadius;
            
            if (existing) {
                // Update targets dynamically
                existing.targetX = targetX;
                existing.targetY = targetY;
                existing.similarity = similarity;
                existing.title = rec.item.title;
                newOuterNodes.push(existing);
            } else {
                // Spawn new nodes at random positions near center
                newOuterNodes.push({
                    id: rec.item.id,
                    x: centerX + (Math.random() - 0.5) * 50,
                    y: centerY + (Math.random() - 0.5) * 50,
                    vx: 0,
                    vy: 0,
                    targetX: targetX,
                    targetY: targetY,
                    radius: 20,
                    title: rec.item.title,
                    similarity: similarity,
                    isCenter: false
                });
            }
        });
        
        this.outerNodes = newOuterNodes;
    },

    startLoop() {
        const loop = () => {
            this.updatePhysics();
            this.drawScene();
            this.animationFrameId = requestAnimationFrame(loop);
        };
        this.animationFrameId = requestAnimationFrame(loop);
    },

    stopLoop() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
    },

    // Physics Engine: Spring attractors + node collision separation
    updatePhysics() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        // Update Center Node
        if (this.centerNode) {
            // Spring towards canvas center
            const ax = (centerX - this.centerNode.x) * this.spring;
            const ay = (centerY - this.centerNode.y) * this.spring;
            this.centerNode.vx = (this.centerNode.vx + ax) * this.damping;
            this.centerNode.vy = (this.centerNode.vy + ay) * this.damping;
            this.centerNode.x += this.centerNode.vx;
            this.centerNode.y += this.centerNode.vy;
            
            // Drift slightly if hovered
            if (this.mouse.hoveredNode === this.centerNode) {
                const dx = this.mouse.x - this.centerNode.x;
                const dy = this.mouse.y - this.centerNode.y;
                this.centerNode.x += dx * 0.08;
                this.centerNode.y += dy * 0.08;
            }
        }

        // Update Outer Nodes
        this.outerNodes.forEach(node => {
            // 1. Spring force pulling towards orbit targets
            const ax = (node.targetX - node.x) * this.spring;
            const ay = (node.targetY - node.y) * this.spring;
            
            node.vx = (node.vx + ax) * this.damping;
            node.vy = (node.vy + ay) * this.damping;
            
            node.x += node.vx;
            node.y += node.vy;
            
            // 2. Separation force (prevent overlaps)
            this.outerNodes.forEach(other => {
                if (other === node) return;
                const dx = other.x - node.x;
                const dy = other.y - node.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const minDist = node.radius + other.radius + 15;
                
                if (dist < minDist && dist > 0) {
                    const force = (minDist - dist) * 0.05;
                    const ux = dx / dist;
                    const uy = dy / dist;
                    
                    node.vx -= ux * force;
                    node.vy -= uy * force;
                    other.vx += ux * force;
                    other.vy += uy * force;
                }
            });
            
            // 3. Attraction towards mouse cursor on hover
            if (this.mouse.hoveredNode === node) {
                const dx = this.mouse.x - node.x;
                const dy = this.mouse.y - node.y;
                node.x += dx * 0.12;
                node.y += dy * 0.12;
            }
        });
    },

    drawScene() {
        const ctx = this.ctx;
        if (!ctx) return;
        
        // Clear canvas
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 1. Draw Background grid lines (futuristic visualization texture)
        this.drawBackgroundGrid(ctx);
        
        if (!this.centerNode) return;
        
        const primaryColor = this.activeType === 'movies' ? '#06b6d4' : '#a855f7';
        const primaryColorGlow = this.activeType === 'movies' ? 'rgba(6, 182, 212, 0.4)' : 'rgba(168, 85, 247, 0.4)';
        
        // 2. Draw Links (Edges) first so they render behind nodes
        this.outerNodes.forEach(node => {
            // Opacity proportional to similarity
            const linkOpacity = Math.max(0.1, node.similarity * 0.5);
            ctx.beginPath();
            ctx.moveTo(this.centerNode.x, this.centerNode.y);
            ctx.lineTo(node.x, node.y);
            
            ctx.strokeStyle = this.activeType === 'movies' 
                ? `rgba(6, 182, 212, ${linkOpacity})` 
                : `rgba(99, 102, 241, ${linkOpacity})`;
                
            ctx.lineWidth = Math.max(1, node.similarity * 4.5);
            ctx.stroke();
            
            // Draw connecting dot speed pulses along link line
            this.drawLinkPulses(ctx, this.centerNode, node);
        });

        // 3. Draw Outer Nodes
        this.outerNodes.forEach(node => {
            const isHovered = this.mouse.hoveredNode === node;
            const drawRadius = isHovered ? node.radius + 4 : node.radius;
            
            // Color shifts based on similarity score: High = Green, Med = Yellow, Low = Orange/Red
            let color = '#ef4444'; // Red
            if (node.similarity > 0.85) {
                color = '#10b981'; // Green
            } else if (node.similarity > 0.7) {
                color = '#f59e0b'; // Amber
            } else if (node.similarity > 0.5) {
                color = '#38bdf8'; // Light Blue
            }
            
            // Outer node glow aura
            ctx.save();
            ctx.shadowColor = color;
            ctx.shadowBlur = isHovered ? 18 : 6;
            ctx.beginPath();
            ctx.arc(node.x, node.y, drawRadius, 0, 2 * Math.PI);
            ctx.fillStyle = 'rgba(10, 15, 28, 0.85)';
            ctx.fill();
            ctx.strokeStyle = color;
            ctx.lineWidth = isHovered ? 3 : 2;
            ctx.stroke();
            ctx.restore();
            
            // Node label text
            ctx.fillStyle = '#f8fafc';
            ctx.font = '500 11px Outfit, Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(this.truncateText(node.title, 12), node.x, node.y - drawRadius - 8);
            
            // Matching percentage text
            ctx.fillStyle = color;
            ctx.font = 'bold 10px JetBrains Mono, monospace';
            ctx.fillText(`${Math.round(node.similarity * 100)}%`, node.x, node.y + 4);
        });

        // 4. Draw Center Node
        const centerHovered = this.mouse.hoveredNode === this.centerNode;
        const centerRadius = centerHovered ? this.centerNode.radius + 4 : this.centerNode.radius;
        
        ctx.save();
        ctx.shadowColor = primaryColor;
        ctx.shadowBlur = centerHovered ? 25 : 12;
        ctx.beginPath();
        ctx.arc(this.centerNode.x, this.centerNode.y, centerRadius, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
        ctx.fill();
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = centerHovered ? 4 : 3.5;
        ctx.stroke();
        ctx.restore();
        
        // Draw center label
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 12px Outfit, Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.truncateText(this.centerNode.title, 14), this.centerNode.x, this.centerNode.y + 4);
    },

    drawBackgroundGrid(ctx) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.015)';
        ctx.lineWidth = 1;
        const step = 40;
        
        for (let x = 0; x < this.canvas.width; x += step) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.canvas.height);
            ctx.stroke();
        }
        for (let y = 0; y < this.canvas.height; y += step) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.canvas.width, y);
            ctx.stroke();
        }
    },

    // Animate glowing particles flowing along connection links
    drawLinkPulses(ctx, p1, p2) {
        // Pulse moves back and forth based on active animation timer
        const speed = 0.002;
        const time = (Date.now() * speed) % 1;
        
        const px = p1.x + (p2.x - p1.x) * time;
        const py = p1.y + (p2.y - p1.y) * time;
        
        const pulseColor = this.activeType === 'movies' ? '#22d3ee' : '#a5b4fc';
        
        ctx.save();
        ctx.shadowColor = pulseColor;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
        ctx.fillStyle = pulseColor;
        ctx.fill();
        ctx.restore();
    },

    truncateText(text, max) {
        return text.length > max ? text.slice(0, max - 2) + '..' : text;
    }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    // Wait for canvas to load
    if (Visualizer.canvas) {
        Visualizer.init();
    } else {
        setTimeout(() => {
            Visualizer.canvas = document.getElementById('visualizer-canvas');
            Visualizer.init();
        }, 100);
    }
});

window.Visualizer = Visualizer;
