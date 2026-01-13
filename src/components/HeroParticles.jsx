import React, { useEffect, useRef } from 'react';

const HeroParticles = () => {
    const canvasRef = useRef(null);
    const animationRef = useRef(null);
    const particlesRef = useRef([]);
    const mouseRef = useRef({ x: 0, y: 0, isMoving: false });

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let width = 0;
        let height = 0;
        let time = 0;

        // Configuration
        const config = {
            particleCount: 180,
            particleSize: 1.2,
            mouseRepelRadius: 120,
            waveFrequency: 0.8,
            waveAmplitude: 60,
            colors: [
                '249, 115, 22', // Orange-500
                '251, 146, 60', // Orange-400
                '234, 88, 12'   // Orange-700
            ],
            speed: 0.4,
            connectionDistance: 100,
            fov: 600
        };

        // Initialize canvas
        const initCanvas = () => {
            const parent = canvas.parentElement;
            if (!parent) return;

            width = canvas.width = parent.offsetWidth;
            height = canvas.height = parent.offsetHeight;
        };

        // Particle class
        class Particle {
            constructor() {
                this.reset();
                this.y = Math.random() * height;
                this.baseColor = config.colors[Math.floor(Math.random() * config.colors.length)];
            }

            reset() {
                this.originalX = Math.random() * width;
                this.x = this.originalX;
                this.y = height + Math.random() * 100;
                this.size = Math.random() * config.particleSize + 0.5;
                this.speed = Math.random() * 0.4 + 0.2;
                this.waveOffset = Math.random() * Math.PI * 2;
                this.z = Math.random() * 100 - 50;
            }

            update() {
                // Move upward with slight horizontal wave
                this.y -= this.speed;
                const waveX = Math.sin(time * config.waveFrequency + this.waveOffset) * config.waveAmplitude;
                this.x = this.originalX + waveX;

                // Simple 3D effect
                const scale = config.fov / (config.fov + this.z);
                this.renderX = this.x * scale;
                this.renderY = this.y * scale;
                this.renderSize = this.size * scale;

                // Mouse interaction
                if (mouseRef.current.isMoving) {
                    const dx = this.renderX - mouseRef.current.x;
                    const dy = this.renderY - mouseRef.current.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < config.mouseRepelRadius) {
                        const force = (config.mouseRepelRadius - distance) / config.mouseRepelRadius;
                        this.x += (dx / distance) * force * 8;
                        this.y += (dy / distance) * force * 8;
                    }
                }

                // Reset when off screen
                if (this.y < -50) {
                    this.reset();
                    this.y = height + 50;
                }
            }

            draw() {
                const alpha = Math.min(0.8, 0.3 + (this.y / height) * 0.5);
                ctx.beginPath();
                ctx.arc(this.renderX, this.renderY, this.renderSize, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${this.baseColor}, ${alpha})`;
                ctx.fill();
            }
        }

        // Initialize particles
        const initParticles = () => {
            particlesRef.current = [];
            for (let i = 0; i < config.particleCount; i++) {
                particlesRef.current.push(new Particle());
            }
        };

        // Draw connections
        const drawConnections = () => {
            const particles = particlesRef.current;

            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const p1 = particles[i];
                    const p2 = particles[j];

                    const dx = p1.renderX - p2.renderX;
                    const dy = p1.renderY - p2.renderY;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < config.connectionDistance) {
                        const alpha = 0.15 * (1 - distance / config.connectionDistance);
                        ctx.beginPath();
                        ctx.moveTo(p1.renderX, p1.renderY);
                        ctx.lineTo(p2.renderX, p2.renderY);
                        ctx.strokeStyle = `rgba(249, 115, 22, ${alpha})`;
                        ctx.lineWidth = 0.5;
                        ctx.stroke();
                    }
                }
            }
        };

        // Mouse handlers
        const handleMouseMove = (e) => {
            const rect = canvas.getBoundingClientRect();
            mouseRef.current = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                isMoving: true
            };

            // Reset mouse movement after inactivity
            clearTimeout(mouseRef.current.timeout);
            mouseRef.current.timeout = setTimeout(() => {
                mouseRef.current.isMoving = false;
            }, 100);
        };

        const handleMouseLeave = () => {
            mouseRef.current.isMoving = false;
        };

        // Animation loop
        const animate = () => {
            // Clear with subtle fade for trail effect
            ctx.fillStyle = 'rgba(10, 10, 15, 0.05)';
            ctx.fillRect(0, 0, width, height);

            time += 0.01;

            // Update and draw particles
            particlesRef.current.forEach(particle => {
                particle.update();
                particle.draw();
            });

            // Draw connections
            drawConnections();

            animationRef.current = requestAnimationFrame(animate);
        };

        // Initialize
        initCanvas();
        initParticles();
        animate();

        // Event listeners
        canvas.addEventListener('mousemove', handleMouseMove);
        canvas.addEventListener('mouseleave', handleMouseLeave);
        window.addEventListener('resize', () => {
            initCanvas();
            initParticles();
        });

        // Cleanup
        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
            canvas.removeEventListener('mousemove', handleMouseMove);
            canvas.removeEventListener('mouseleave', handleMouseLeave);
            window.removeEventListener('resize', initCanvas);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'auto',
                zIndex: 0
            }}
        />
    );
};

export default HeroParticles;