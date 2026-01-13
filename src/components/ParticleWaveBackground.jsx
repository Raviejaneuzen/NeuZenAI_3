import React, { useEffect, useRef, useState, useCallback } from 'react';

const AdvancedParticleBackground = () => {
    const canvasRef = useRef(null);
    const mouseRef = useRef({ x: 0, y: 0, isMoving: false });
    const [colorTheme, setColorTheme] = useState('sunset'); // sunset, ocean, forest

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let animationFrameId;
        let width, height;
        let particles = [];
        let time = 0;
        let mouseMoved = false;

        // Color themes
        const colorThemes = {
            sunset: [
                '255, 87, 34',    // Deep orange
                '255, 152, 0',    // Amber
                '255, 193, 7',    // Yellow
                '156, 39, 176',   // Purple
                '103, 58, 183'    // Deep purple
            ],
            ocean: [
                '3, 169, 244',    // Light blue
                '33, 150, 243',   // Blue
                '0, 188, 212',    // Cyan
                '0, 150, 136',    // Teal
                '76, 175, 80'     // Green
            ],
            forest: [
                '56, 142, 60',    // Green
                '104, 159, 56',   // Light green
                '205, 220, 57',   // Lime
                '255, 193, 7',    // Yellow
                '121, 85, 72'     // Brown
            ]
        };

        const currentColors = colorThemes[colorTheme];

        // Configuration
        const config = {
            particleCount: 600,
            helixCount: 3,           // Multiple helixes
            connectionDistance: 100, // Distance to connect particles
            mouseRepelRadius: 150,   // Mouse interaction radius
            baseSpeed: 0.3,
            helixRadius: 180,
            fov: 800
        };

        // Handle resize
        const handleResize = () => {
            width = canvas.width = canvas.parentElement.offsetWidth;
            height = canvas.height = canvas.parentElement.offsetHeight;
        };

        // Track mouse
        const handleMouseMove = (e) => {
            const rect = canvas.getBoundingClientRect();
            mouseRef.current = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                isMoving: true
            };
            mouseMoved = true;

            // Reset after inactivity
            clearTimeout(mouseRef.current.timeout);
            mouseRef.current.timeout = setTimeout(() => {
                mouseRef.current.isMoving = false;
            }, 100);
        };

        // Particle class
        class Particle {
            constructor(helixId = 0) {
                this.helixId = helixId;
                this.reset(true);
                this.connections = [];
            }

            reset(initial = false) {
                // Start position - randomize starting Y for natural flow
                this.y = initial ? Math.random() * height * 1.5 : height + 50;

                // Each helix has slightly different properties
                this.speed = config.baseSpeed * (0.8 + Math.random() * 0.4);
                this.size = (1 + Math.random() * 3) * (this.helixId * 0.3 + 1);

                // Color from theme
                this.baseColor = currentColors[Math.floor(Math.random() * currentColors.length)];
                this.color = `rgba(${this.baseColor},`;

                // Helix properties
                this.helixOffset = (Math.PI * 2 / config.helixCount) * this.helixId;
                this.offsetAngle = Math.random() * Math.PI * 2;
                this.offsetDist = Math.random() * 40;

                // For smooth animation
                this.noiseOffset = Math.random() * 1000;
            }

            update() {
                // Move upward
                this.y -= this.speed;

                // Reset when off screen
                if (this.y < -100) {
                    this.reset();
                }

                // Add subtle noise for organic movement
                const noise = Math.sin(time * 0.5 + this.noiseOffset) * 0.5;

                // Helix calculation
                const twist = (this.y * 0.002) + (time * 0.3) + this.helixOffset;
                const helixRadius = config.helixRadius + noise * 20;

                // 3D position
                const baseX = Math.cos(twist) * helixRadius;
                const baseZ = Math.sin(twist) * helixRadius;

                // Volumetric spread
                const thicknessX = Math.cos(this.offsetAngle + time * 0.1) * this.offsetDist;
                const thicknessZ = Math.sin(this.offsetAngle + time * 0.1) * this.offsetDist;

                const x3d = baseX + thicknessX;
                const z3d = baseZ + thicknessZ;

                // Center position with parallax based on helix ID
                const centerX = width * (0.5 + this.helixId * 0.1 - 0.1);

                // Subtle horizontal sway
                const sway = Math.sin(time * 0.2 + this.helixId) * 30;

                // Perspective
                const scale = config.fov / (config.fov + z3d);

                this.x = centerX + sway + x3d * scale;
                this.scale = Math.max(0.1, scale);
                this.z = z3d;

                // Mouse interaction
                if (mouseRef.current.isMoving && mouseMoved) {
                    const dx = this.x - mouseRef.current.x;
                    const dy = this.y - mouseRef.current.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < config.mouseRepelRadius) {
                        const force = (config.mouseRepelRadius - distance) / config.mouseRepelRadius;
                        this.x += (dx / distance) * force * 15;
                        this.y += (dy / distance) * force * 15;
                    }
                }
            }

            draw() {
                if (this.scale <= 0) return;

                ctx.beginPath();
                const radius = this.size * this.scale;
                ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);

                // Alpha based on depth and position
                const depthAlpha = Math.max(0.05, this.scale * 0.7);
                const yAlpha = 1 - Math.abs(this.y - height / 2) / (height / 2) * 0.5;
                const alpha = depthAlpha * yAlpha;

                ctx.fillStyle = this.color + alpha + ')';
                ctx.fill();

                // Glow effect for larger particles
                if (this.size > 2) {
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, radius * 1.5, 0, Math.PI * 2);
                    const gradient = ctx.createRadialGradient(
                        this.x, this.y, radius,
                        this.x, this.y, radius * 1.5
                    );
                    gradient.addColorStop(0, this.color + alpha * 0.3 + ')');
                    gradient.addColorStop(1, this.color + '0)');
                    ctx.fillStyle = gradient;
                    ctx.fill();
                }
            }
        }

        // Draw connections between nearby particles
        const drawConnections = () => {
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const p1 = particles[i];
                    const p2 = particles[j];

                    const dx = p1.x - p2.x;
                    const dy = p1.y - p2.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < config.connectionDistance) {
                        const alpha = 0.15 * (1 - distance / config.connectionDistance);

                        ctx.beginPath();
                        ctx.moveTo(p1.x, p1.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.strokeStyle = `rgba(${currentColors[0]}, ${alpha})`;
                        ctx.lineWidth = 0.5;
                        ctx.stroke();
                    }
                }
            }
        };

        // Initialize particles
        const init = () => {
            handleResize();
            particles = [];

            // Create particles for each helix
            for (let h = 0; h < config.helixCount; h++) {
                const particlesPerHelix = Math.floor(config.particleCount / config.helixCount);

                for (let i = 0; i < particlesPerHelix; i++) {
                    particles.push(new Particle(h));
                }
            }
        };

        // Animation loop
        const animate = () => {
            // Clear with subtle fade for trailing effect
            ctx.fillStyle = 'rgba(10, 10, 15, 0.05)';
            ctx.fillRect(0, 0, width, height);

            time += 0.01;

            // Update and draw particles
            particles.forEach(p => {
                p.update();
                p.draw();
            });

            // Draw connections
            drawConnections();

            animationFrameId = requestAnimationFrame(animate);
        };

        // Event listeners
        window.addEventListener('resize', handleResize);
        canvas.addEventListener('mousemove', handleMouseMove);
        canvas.addEventListener('mouseleave', () => {
            mouseRef.current.isMoving = false;
        });

        // Start
        init();
        animate();

        // Cleanup
        return () => {
            window.removeEventListener('resize', handleResize);
            canvas.removeEventListener('mousemove', handleMouseMove);
            canvas.removeEventListener('mouseleave', () => {
                mouseRef.current.isMoving = false;
            });
            cancelAnimationFrame(animationFrameId);
        };
    }, [colorTheme]); // Re-run when color theme changes

    return (
        <div style={{ position: 'relative', width: '100%', height: '100vh' }}>
            <canvas
                ref={canvasRef}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'auto', // Changed to enable mouse interaction
                    zIndex: 0,
                    background: 'linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%)'
                }}
            />

            {/* Optional color theme selector */}
            <div style={{
                position: 'absolute',
                bottom: '20px',
                right: '20px',
                zIndex: 10,
                display: 'flex',
                gap: '10px'
            }}>
                {['sunset', 'ocean', 'forest'].map(theme => (
                    <button
                        key={theme}
                        onClick={() => setColorTheme(theme)}
                        style={{
                            padding: '8px 16px',
                            background: theme === colorTheme ? '#333' : '#111',
                            color: 'white',
                            border: '1px solid #444',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px'
                        }}
                    >
                        {theme}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default AdvancedParticleBackground;