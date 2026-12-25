(function () {
  class ChristmasTreeScene {
    constructor(container, onSelectMemory) {
      this.container = container;
      this.onSelectMemory = onSelectMemory;
      this.autoRotate = true;
      this.polaroids = [];
      this.carouselHorses = [];
      this.hoveredPolaroid = null;
      this.pointerDownPos = { x: 0, y: 0 };
      this.clock = new THREE.Clock();

      this.init();
      this.buildBackdrop();
      this.buildGroundGlow();
      this.buildGifts();
      this.buildTreeParticles();
      this.buildSpiralGarland();
      this.buildOrnaments();
      this.buildStarTopper();
      this.buildCarousel();
      this.bindEvents();
      this.animate();
    }

    init() {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x140603, 0.018);

      this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160);
      this.camera.position.set(0, 5.2, 19.5);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
      this.container.appendChild(this.renderer.domElement);

      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.06;
      this.controls.target.set(0, 4.4, 0);
      this.controls.minDistance = 9;
      this.controls.maxDistance = 30;
      this.controls.maxPolarAngle = Math.PI * 0.56;
      this.controls.minPolarAngle = Math.PI * 0.18;

      // Root group that rotates gently
      this.treeGroup = new THREE.Group();
      this.scene.add(this.treeGroup);

      // Lighting
      const ambient = new THREE.AmbientLight(0xffdfc2, 0.65);
      this.scene.add(ambient);

      const warmKey = new THREE.PointLight(0xffb86c, 2.2, 35);
      warmKey.position.set(6, 11, 10);
      this.scene.add(warmKey);

      const rimLight = new THREE.PointLight(0xff5e4d, 1.5, 30);
      rimLight.position.set(-8, 8, -8);
      this.scene.add(rimLight);

      const topGlow = new THREE.PointLight(0xffe29a, 1.8, 22);
      topGlow.position.set(0, 10.2, 0);
      this.treeGroup.add(topGlow);

      this.raycaster = new THREE.Raycaster();
      this.mouse = new THREE.Vector2();
    }

    createGlowTexture(innerColor, outerColor) {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(0.35, outerColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(canvas);
    }

    buildBackdrop() {
      const count = 420;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const cGold = new THREE.Color(0xffd792);
      const cWarm = new THREE.Color(0xff9a62);

      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 48;
        positions[i * 3 + 1] = Math.random() * 24 - 2;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 48;

        const c = Math.random() > 0.4 ? cGold : cWarm;
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.PointsMaterial({
        size: 0.22,
        map: this.createGlowTexture('rgba(255,245,215,1)', 'rgba(255,190,110,0.35)'),
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      this.bgStars = new THREE.Points(geo, mat);
      this.scene.add(this.bgStars);
    }

    buildGroundGlow() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 512, 512);

      const baseGrad = ctx.createRadialGradient(256, 256, 10, 256, 256, 250);
      baseGrad.addColorStop(0, 'rgba(218, 128, 52, 0.45)');
      baseGrad.addColorStop(0.45, 'rgba(130, 62, 22, 0.22)');
      baseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, 512, 512);

      // Concentric glowing ripples like in the reference image
      [95, 140, 185, 225].forEach((radius, idx) => {
        ctx.beginPath();
        ctx.arc(256, 256, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(245, 182, 105, ${0.34 - idx * 0.06})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      });

      const tex = new THREE.CanvasTexture(canvas);
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = -0.02;
      this.scene.add(plane);
    }

    buildGifts() {
      const giftSpecs = [
        { x: -3.2, z: 2.2, w: 0.9, h: 0.7, d: 0.9, color: 0xa92228, ribbon: 0xf4c977, rot: 0.3 },
        { x: -2.1, z: 3.1, w: 0.85, h: 0.9, d: 0.85, color: 0x1e5c42, ribbon: 0xd9383a, rot: -0.4 },
        { x: -0.6, z: 3.5, w: 0.95, h: 0.75, d: 0.95, color: 0x5c3424, ribbon: 0xf4c977, rot: 0.2 },
        { x: 0.8, z: 3.3, w: 0.75, h: 0.75, d: 0.75, color: 0xf5efe6, ribbon: 0xa92228, rot: -0.25 },
        { x: 2.5, z: 2.7, w: 0.9, h: 0.85, d: 0.9, color: 0x1e5c42, ribbon: 0xf4c977, rot: 0.5 },
        { x: 3.4, z: 1.4, w: 1.0, h: 0.65, d: 0.8, color: 0xe6c896, ribbon: 0x6e1a1e, rot: -0.3 },
        { x: 1.9, z: -2.9, w: 0.95, h: 0.7, d: 0.95, color: 0xa92228, ribbon: 0xf4c977, rot: 0.15 },
        { x: -1.8, z: -2.8, w: 0.85, h: 0.8, d: 0.85, color: 0xd8a85c, ribbon: 0xa92228, rot: -0.5 },
        { x: -3.5, z: -0.8, w: 0.8, h: 0.75, d: 0.8, color: 0x1e5c42, ribbon: 0xf5efe6, rot: 0.45 },
        { x: 0.1, z: -3.4, w: 0.9, h: 0.8, d: 0.9, color: 0x6e3b28, ribbon: 0xf4c977, rot: 0.2 },
      ];

      giftSpecs.forEach((g) => {
        const group = new THREE.Group();
        const boxMat = new THREE.MeshStandardMaterial({
          color: g.color,
          roughness: 0.45,
          metalness: 0.1,
        });
        const ribbonMat = new THREE.MeshStandardMaterial({
          color: g.ribbon,
          roughness: 0.3,
          metalness: 0.45,
        });

        const box = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), boxMat);
        box.position.y = g.h / 2;
        group.add(box);

        const r1 = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.03, g.h + 0.03, g.d * 0.16), ribbonMat);
        r1.position.y = g.h / 2;
        group.add(r1);

        const r2 = new THREE.Mesh(new THREE.BoxGeometry(g.w * 0.16, g.h + 0.03, g.d + 0.03), ribbonMat);
        r2.position.y = g.h / 2;
        group.add(r2);

        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 8, 16), ribbonMat);
        bow.position.y = g.h + 0.06;
        bow.rotation.x = Math.PI / 2;
        group.add(bow);

        group.position.set(g.x, 0, g.z);
        group.rotation.y = g.rot;
        this.treeGroup.add(group);
      });
    }

    buildTreeParticles() {
      const count = 2400;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const palette = [
        new THREE.Color(0xffcf70),
        new THREE.Color(0xff9b42),
        new THREE.Color(0xd9383a),
        new THREE.Color(0xfff1d0),
        new THREE.Color(0x2e6f40),
      ];

      const treeHeight = 8.4;
      const maxRadius = 3.5;

      for (let i = 0; i < count; i++) {
        const t = Math.pow(Math.random(), 0.78);
        const y = 0.7 + t * treeHeight;
        const radiusAtY = (1 - t) * maxRadius * (0.45 + 0.6 * Math.random());
        const angle = Math.random() * Math.PI * 2;

        positions[i * 3] = Math.cos(angle) * radiusAtY;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = Math.sin(angle) * radiusAtY;

        const c = palette[Math.floor(Math.random() * palette.length)];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.PointsMaterial({
        size: 0.21,
        map: this.createGlowTexture('rgba(255,250,235,1)', 'rgba(255,180,90,0.4)'),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      this.treePoints = new THREE.Points(geo, mat);
      this.treeGroup.add(this.treePoints);
    }

    buildSpiralGarland() {
      const points = [];
      const turns = 4.6;
      const steps = 220;
      const height = 8.2;
      const baseR = 3.85;

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * Math.PI * 2 * turns;
        const r = (1 - t * 0.92) * baseR;
        const y = 0.7 + t * height;
        points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
      }

      const curve = new THREE.CatmullRomCurve3(points);
      const tubeGeo = new THREE.TubeGeometry(curve, 200, 0.032, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0xffc56e,
        transparent: true,
        opacity: 0.78,
      });
      this.treeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

      // Sparkling dust along the spiral
      const sparkCount = 460;
      const sparkPos = new Float32Array(sparkCount * 3);
      for (let i = 0; i < sparkCount; i++) {
        const pt = curve.getPointAt(Math.random());
        sparkPos[i * 3] = pt.x + (Math.random() - 0.5) * 0.16;
        sparkPos[i * 3 + 1] = pt.y + (Math.random() - 0.5) * 0.16;
        sparkPos[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 0.16;
      }
      const sparkGeo = new THREE.BufferGeometry();
      sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
      const sparkMat = new THREE.PointsMaterial({
        size: 0.18,
        color: 0xffe2a6,
        map: this.createGlowTexture('rgba(255,255,240,1)', 'rgba(255,190,90,0.45)'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.treeGroup.add(new THREE.Points(sparkGeo, sparkMat));
    }

    buildOrnaments() {
      const ornamentColors = [0xc92a2a, 0xe8b054, 0xf2ece1, 0xb86e38];
      const count = 78;
      const sphereGeo = new THREE.SphereGeometry(1, 20, 20);

      for (let i = 0; i < count; i++) {
        const t = 0.05 + (i / count) * 0.88;
        const angle = i * 2.39996; // Golden angle
        const r = (1 - t) * 3.35 + 0.15;
        const y = 0.85 + t * 7.9;

        const color = ornamentColors[i % ornamentColors.length];
        const mat = new THREE.MeshStandardMaterial({
          color,
          roughness: 0.18,
          metalness: 0.65,
        });

        const ball = new THREE.Mesh(sphereGeo, mat);
        const scale = 0.14 + Math.random() * 0.12;
        ball.scale.setScalar(scale);
        ball.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
        this.treeGroup.add(ball);
      }
    }

    buildStarTopper() {
      const shape = new THREE.Shape();
      const outerR = 0.68;
      const innerR = 0.28;
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      extrudeGeo.center();

      const starMat = new THREE.MeshStandardMaterial({
        color: 0xffdf8e,
        emissive: 0xd48e2a,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.7,
      });

      this.star = new THREE.Mesh(extrudeGeo, starMat);
      this.star.position.set(0, 9.55, 0);
      this.treeGroup.add(this.star);
    }

    buildCarousel() {
      this.carouselGroup = new THREE.Group();
      this.carouselGroup.position.set(0, 10.65, 0);
      this.treeGroup.add(this.carouselGroup);

      // Decorative green & red canopy ring texture
      const rimCanvas = document.createElement('canvas');
      rimCanvas.width = 1024;
      rimCanvas.height = 128;
      const ctx = rimCanvas.getContext('2d');
      ctx.fillStyle = '#184a36';
      ctx.fillRect(0, 0, 1024, 128);

      // Gold borders
      ctx.fillStyle = '#f2c97d';
      ctx.fillRect(0, 0, 1024, 12);
      ctx.fillRect(0, 116, 1024, 12);

      // Festive panels with stars and red gems
      for (let i = 0; i < 8; i++) {
        const x = i * 128;
        ctx.strokeStyle = '#f2c97d';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 8, 22, 112, 84);

        if (i % 2 === 0) {
          ctx.fillStyle = '#f2c97d';
          ctx.font = 'bold 34px serif';
          ctx.textAlign = 'center';
          ctx.fillText('★', x + 64, 76);
        } else {
          ctx.fillStyle = '#faf0de';
          ctx.beginPath();
          ctx.arc(x + 64, 92, 34, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#b3242b';
          ctx.beginPath();
          ctx.arc(x + 64, 74, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const rimTex = new THREE.CanvasTexture(rimCanvas);
      rimTex.wrapS = THREE.RepeatWrapping;

      const outerBand = new THREE.Mesh(
        new THREE.CylinderGeometry(4.15, 4.15, 0.72, 48, 1, true),
        new THREE.MeshStandardMaterial({
          map: rimTex,
          roughness: 0.35,
          metalness: 0.25,
          side: THREE.DoubleSide,
        })
      );
      this.carouselGroup.add(outerBand);

      const innerRedBand = new THREE.Mesh(
        new THREE.CylinderGeometry(3.85, 3.85, 0.68, 48, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0x8d1b22,
          roughness: 0.45,
          side: THREE.DoubleSide,
        })
      );
      this.carouselGroup.add(innerRedBand);

      // Gold spikes on top of carousel ring
      const spikeGeo = new THREE.ConeGeometry(0.08, 0.26, 8);
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf4cb7c,
        metalness: 0.7,
        roughness: 0.25,
      });

      const horseCount = 6;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const spike = new THREE.Mesh(spikeGeo, goldMat);
        spike.position.set(Math.cos(a) * 4.08, 0.48, Math.sin(a) * 4.08);
        this.carouselGroup.add(spike);
      }

      // Hanging white reindeer / carousel horses
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.38 });
      const saddleMat = new THREE.MeshStandardMaterial({ color: 0xb3242b, roughness: 0.4 });

      for (let i = 0; i < horseCount; i++) {
        const angle = (i / horseCount) * Math.PI * 2;
        const radius = 3.75;
        const anchor = new THREE.Group();
        anchor.position.set(Math.cos(angle) * radius, -0.34, Math.sin(angle) * radius);
        anchor.rotation.y = -angle;

        // Pole / string
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.45, 8), goldMat);
        pole.position.y = -0.72;
        anchor.add(pole);

        // Horse body group
        const horse = new THREE.Group();
        horse.position.y = -1.42;

        const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.72), whiteMat);
        horse.add(body);

        const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.12, 0.34), saddleMat);
        saddle.position.y = 0.12;
        horse.add(saddle);

        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.38, 0.2), whiteMat);
        neck.position.set(0, 0.24, 0.28);
        neck.rotation.x = 0.42;
        horse.add(neck);

        const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.32), whiteMat);
        head.position.set(0, 0.4, 0.44);
        head.rotation.x = 0.2;
        horse.add(head);

        // 4 legs (galloping pose)
        const legGeo = new THREE.BoxGeometry(0.08, 0.32, 0.09);
        const legOffsets = [
          [-0.08, -0.22, 0.24, -0.45],
          [0.08, -0.22, 0.22, -0.3],
          [-0.08, -0.22, -0.24, 0.45],
          [0.08, -0.22, -0.22, 0.3],
        ];
        legOffsets.forEach(([lx, ly, lz, rx]) => {
          const leg = new THREE.Mesh(legGeo, whiteMat);
          leg.position.set(lx, ly, lz);
          leg.rotation.x = rx;
          horse.add(leg);
        });

        anchor.add(horse);
        this.carouselGroup.add(anchor);
        this.carouselHorses.push({ horse, phase: i * 1.1 });
      }
    }

    createPolaroidTexture(memory, isBack = false) {
      const canvas = document.createElement('canvas');
      canvas.width = 420;
      canvas.height = 510;
      const ctx = canvas.getContext('2d');

      // Cream polaroid card background
      ctx.fillStyle = '#faf6ee';
      ctx.fillRect(0, 0, 420, 510);

      // Subtle border
      ctx.strokeStyle = '#d8cbb8';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 414, 504);

      if (isBack) {
        ctx.strokeStyle = 'rgba(168, 36, 44, 0.25)';
        ctx.lineWidth = 3;
        ctx.strokeRect(24, 24, 372, 462);
        ctx.fillStyle = '#a8242c';
        ctx.font = 'bold 48px serif';
        ctx.textAlign = 'center';
        ctx.fillText('♥', 210, 240);
        ctx.fillStyle = '#7b5d4e';
        ctx.font = 'italic 22px Georgia, serif';
        ctx.fillText('Kỷ niệm yêu thương', 210, 295);
        return new THREE.CanvasTexture(canvas);
      }

      // Dark placeholder frame while image loads
      ctx.fillStyle = '#24140e';
      ctx.fillRect(26, 26, 368, 368);

      // Caption text
      ctx.fillStyle = '#3c261d';
      ctx.font = '600 22px Georgia, serif';
      ctx.textAlign = 'center';
      const caption = (memory.caption || 'Kỷ niệm').slice(0, 26);
      ctx.fillText(caption, 210, 438);

      ctx.fillStyle = '#8b6f5e';
      ctx.font = '500 16px sans-serif';
      ctx.fillText(memory.date || '', 210, 470);

      const texture = new THREE.CanvasTexture(canvas);
      texture.encoding = THREE.sRGBEncoding;

      if (memory.photo) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          const size = 368;
          if (!iw || !ih || memory.photo.startsWith('data:image/svg+xml')) {
            ctx.drawImage(img, 26, 26, size, size);
          } else {
            const scale = Math.max(size / iw, size / ih);
            const sw = size / scale;
            const sh = size / scale;
            const sx = (iw - sw) / 2;
            const sy = (ih - sh) / 2;
            ctx.drawImage(img, sx, sy, sw, sh, 26, 26, size, size);
          }
          texture.needsUpdate = true;
        };
        img.src = memory.photo;
      }

      return texture;
    }

    setMemories(memories) {
      // Remove previous polaroids
      this.polaroids.forEach((p) => this.treeGroup.remove(p));
      this.polaroids = [];

      if (!memories || memories.length === 0) return;

      const count = memories.length;
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf4cb7c,
        metalness: 0.75,
        roughness: 0.25,
      });

      memories.forEach((mem, idx) => {
        const t = 0.14 + (idx / Math.max(count, 1)) * 0.68;
        const angle = idx * ((Math.PI * 2) / Math.min(count, 5)) + t * 2.1;
        const radius = (1 - t) * 3.45 + 0.62;
        const y = 1.45 + t * 6.9;

        const group = new THREE.Group();
        group.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        group.lookAt(Math.cos(angle) * (radius + 5), y, Math.sin(angle) * (radius + 5));
        group.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.06;

        const frontTex = this.createPolaroidTexture(mem, false);
        const backTex = this.createPolaroidTexture(mem, true);

        const cardGeo = new THREE.BoxGeometry(1.18, 1.44, 0.03);
        const sideMat = new THREE.MeshStandardMaterial({ color: 0xebe2d3, roughness: 0.6 });
        const materials = [
          sideMat,
          sideMat,
          sideMat,
          sideMat,
          new THREE.MeshBasicMaterial({ map: frontTex, toneMapped: false }),
          new THREE.MeshBasicMaterial({ map: backTex, toneMapped: false }),
        ];

        const card = new THREE.Mesh(cardGeo, materials);
        card.userData = { memoryId: mem.id, memoryIndex: idx };
        group.add(card);

        // Gold hanging ring at top
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 8, 16), goldMat);
        ring.position.y = 0.77;
        group.add(ring);

        group.userData = {
          memoryId: mem.id,
          memoryIndex: idx,
          baseScale: 1,
          phase: idx * 0.9,
          cardMesh: card,
        };

        this.treeGroup.add(group);
        this.polaroids.push(group);
      });
    }

    setAutoRotate(val) {
      this.autoRotate = val;
    }

    bindEvents() {
      const dom = this.renderer.domElement;

      dom.addEventListener('pointerdown', (e) => {
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
      });

      dom.addEventListener('pointermove', (e) => {
        const rect = dom.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);
        const targets = this.polaroids.map((p) => p.userData.cardMesh);
        const hits = this.raycaster.intersectObjects(targets, false);

        if (hits.length > 0) {
          this.hoveredPolaroid = hits[0].object.parent;
          dom.style.cursor = 'pointer';
        } else {
          this.hoveredPolaroid = null;
          dom.style.cursor = 'grab';
        }
      });

      dom.addEventListener('pointerup', (e) => {
        const dx = e.clientX - this.pointerDownPos.x;
        const dy = e.clientY - this.pointerDownPos.y;
        // Treat as click if pointer didn't drag far
        if (Math.hypot(dx, dy) < 8) {
          const rect = dom.getBoundingClientRect();
          this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

          this.raycaster.setFromCamera(this.mouse, this.camera);
          const targets = this.polaroids.map((p) => p.userData.cardMesh);
          const hits = this.raycaster.intersectObjects(targets, false);

          if (hits.length > 0) {
            const idx = hits[0].object.userData.memoryIndex;
            if (typeof this.onSelectMemory === 'function') {
              this.onSelectMemory(idx);
            }
          }
        }
      });

      window.addEventListener('resize', () => {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      });
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const elapsed = this.clock.getElapsedTime();

      if (this.autoRotate) {
        this.treeGroup.rotation.y += 0.0032;
      }

      if (this.carouselGroup) {
        this.carouselGroup.rotation.y += 0.0045;
      }

      // Galloping bobbing motion for carousel horses
      this.carouselHorses.forEach(({ horse, phase }) => {
        horse.position.y = -1.42 + Math.sin(elapsed * 2.6 + phase) * 0.14;
      });

      // Gentle sway & hover scale on polaroid photos
      this.polaroids.forEach((p) => {
        const isHover = this.hoveredPolaroid === p;
        const targetScale = isHover ? 1.18 : 1.0;
        p.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
        p.rotation.x = Math.sin(elapsed * 1.4 + p.userData.phase) * 0.03;
      });

      if (this.star) {
        this.star.rotation.y = Math.sin(elapsed * 0.8) * 0.25;
      }

      if (this.bgStars) {
        this.bgStars.rotation.y = elapsed * 0.015;
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    }
  }

  window.ChristmasTreeScene = ChristmasTreeScene;
})();

(function () {
  const STORAGE_KEY = 'christmas_love_letter_v1';

  // Helper: SVG data URLs for default artwork & song logos
  function svgDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  const DEFAULT_LOGOS = {
    cocoa: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <defs><radialGradient id="g" cx="50%" cy="45%" r="60%"><stop offset="0%" stop-color="#6b341d"/><stop offset="100%" stop-color="#1e0b05"/></radialGradient></defs>
      <rect width="300" height="300" fill="url(#g)"/>
      <path d="M90 155 h100 v42 a38 38 0 0 1 -38 38 h-24 a38 38 0 0 1 -38 -38 z" fill="#f7efe5"/>
      <path d="M190 165 h18 a18 18 0 0 1 0 36 h-18" fill="none" stroke="#f7efe5" stroke-width="10"/>
      <rect x="106" y="146" width="16" height="12" rx="3" fill="#fff"/>
      <rect x="132" y="144" width="16" height="12" rx="3" fill="#fff"/>
      <rect x="158" y="147" width="16" height="12" rx="3" fill="#fff"/>
      <path d="M115 125 q-10 -20 4 -40 M142 122 q-10 -22 5 -44 M168 125 q-10 -20 4 -40" fill="none" stroke="#f5d29b" stroke-width="4" stroke-linecap="round"/>
    </svg>`),
    ferris: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#140c38"/><stop offset="100%" stop-color="#a83b6e"/></linearGradient></defs>
      <rect width="300" height="300" fill="url(#sky)"/>
      <circle cx="150" cy="140" r="76" fill="none" stroke="#ffd89c" stroke-width="4"/>
      <circle cx="150" cy="140" r="52" fill="none" stroke="#ff8ec7" stroke-width="2.5"/>
      <path d="M150 140 L105 265 M150 140 L195 265" stroke="#ffd89c" stroke-width="5"/>
      <circle cx="150" cy="140" r="9" fill="#ffe6a8"/>
      <circle cx="65" cy="55" r="2" fill="#fff"/><circle cx="230" cy="45" r="2.5" fill="#fff"/><circle cx="255" cy="95" r="2" fill="#ffd89c"/>
    </svg>`),
    aurora: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <rect width="300" height="300" fill="#071324"/>
      <path d="M0 160 Q80 70 160 130 T300 95 L300 200 L0 200 Z" fill="#18c9a8" opacity="0.45"/>
      <path d="M0 140 Q95 190 190 100 T300 135 L300 210 L0 210 Z" fill="#4f9eff" opacity="0.4"/>
      <path d="M0 245 L75 185 L135 230 L215 170 L300 245 L300 300 L0 300 Z" fill="#040812"/>
    </svg>`),
    gifts: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <rect width="300" height="300" fill="#2b0d09"/>
      <rect x="85" y="135" width="130" height="105" rx="8" fill="#b3242b"/>
      <rect x="138" y="135" width="24" height="105" fill="#f5c97b"/>
      <rect x="85" y="176" width="130" height="22" fill="#f5c97b"/>
      <circle cx="135" cy="122" r="16" fill="none" stroke="#f5c97b" stroke-width="8"/>
      <circle cx="165" cy="122" r="16" fill="none" stroke="#f5c97b" stroke-width="8"/>
    </svg>`),
    musicLogo1: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="60" fill="#7c1920"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#f5c97b" stroke-width="3" stroke-dasharray="6 4"/>
      <text x="60" y="72" text-anchor="middle" font-size="44" fill="#f5c97b">🎄</text>
    </svg>`),
    musicLogo2: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="60" fill="#184a36"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#ffd894" stroke-width="3"/>
      <text x="60" y="72" text-anchor="middle" font-size="42" fill="#ffd894">🔔</text>
    </svg>`),
    musicLogo3: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="60" fill="#3a1929"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#ff9fb2" stroke-width="3"/>
      <text x="60" y="72" text-anchor="middle" font-size="42" fill="#ff9fb2">♥</text>
    </svg>`),
    shikiLogo: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
      <defs>
        <radialGradient id="sg" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stop-color="#3b2638"/>
          <stop offset="100%" stop-color="#120910"/>
        </radialGradient>
      </defs>
      <rect width="120" height="120" rx="60" fill="url(#sg)"/>
      <circle cx="60" cy="60" r="48" fill="none" stroke="#f5c97b" stroke-width="2.5" stroke-dasharray="5 3"/>
      <circle cx="60" cy="60" r="36" fill="none" stroke="rgba(255,180,196,0.45)" stroke-width="1.5"/>
      <text x="60" y="56" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="22" font-weight="bold" fill="#ffe6bd">Lặng</text>
      <text x="60" y="78" text-anchor="middle" font-family="sans-serif" font-size="11" letter-spacing="2" fill="#ffadc2">SHIKI</text>
    </svg>`),
  };

  const DEFAULT_DATA = {
    recipientMode: false,
    info: {
      recipient: 'Em yêu',
      sender: 'Anh',
      title: 'Gửi em, mùa Noel ấm áp',
      subtitle: 'Chạm vào từng tấm ảnh treo trên cây thông để mở lá thư nhé',
    },
    memories: [
      {
        id: 'm1',
        caption: 'Ly cacao nóng mùa đông',
        date: '25.12.2026',
        title: 'Ngọt ngào như ly cacao đầu đông',
        body: 'Cảm ơn em vì đã luôn ở bên cạnh, làm cho những ngày lạnh nhất cũng trở nên thật ấm áp.\n\nMỗi khoảnh khắc cùng em đều là món quà Giáng sinh tuyệt vời nhất mà anh từng có. Chúc em một mùa Noel thật nhiều niềm vui và luôn mỉm cười thật tươi bên anh nhé!',
        photo: DEFAULT_LOGOS.cocoa,
        hearts: 12,
      },
      {
        id: 'm2',
        caption: 'Vòng quay kỷ niệm',
        date: '14.11.2026',
        title: 'Dưới ánh đèn vòng quay',
        body: 'Anh vẫn nhớ buổi tối hôm ấy khi chúng mình đứng nhìn vòng đu quay rực rỡ sắc màu.\n\nThế giới ngoài kia có xoay vần thế nào, anh vẫn chỉ muốn nắm tay em đi qua hết tất cả những mùa lễ hội sau này.',
        photo: DEFAULT_LOGOS.ferris,
        hearts: 9,
      },
      {
        id: 'm3',
        caption: 'Đêm cực quang rực rỡ',
        date: '02.12.2026',
        title: 'Ước nguyện dưới bầu trời sao',
        body: 'Nếu có một điều ước đêm Giáng sinh, anh ước rằng mọi dự định của hai đứa mình đều thành hiện thực, và chúng mình sẽ cùng nhau đi ngắm bầu trời đẹp nhất thế gian.',
        photo: DEFAULT_LOGOS.aurora,
        hearts: 7,
      },
      {
        id: 'm4',
        caption: 'Món quà bí mật',
        date: '24.12.2026',
        title: 'Gói trọn yêu thương gửi em',
        body: 'Món quà nhỏ này không thể gói hết được tình cảm anh dành cho em đâu, nhưng mong là khi mở từng lá thư này ra, em sẽ cảm thấy được yêu thương thật nhiều!',
        photo: DEFAULT_LOGOS.gifts,
        hearts: 15,
      },
    ],
    songs: [
      {
        id: 's0',
        title: 'Có đôi điều',
        artist: 'Shiki (Lặng EP)',
        logo: 'logo.png',
        builtinTune: 'codoidieu',
        audioUrl: null,
      },
      {
        id: 's1',
        title: 'We Wish You a Merry Christmas',
        artist: 'Hộp nhạc Giáng Sinh',
        logo: DEFAULT_LOGOS.musicLogo1,
        builtinTune: 'merry',
        audioUrl: null,
      },
      {
        id: 's2',
        title: 'Jingle Bells (Music Box)',
        artist: 'Giai điệu Noel',
        logo: DEFAULT_LOGOS.musicLogo2,
        builtinTune: 'jingle',
        audioUrl: null,
      },
      {
        id: 's3',
        title: 'Silent Night (Romantic)',
        artist: 'Đêm thánh an lành',
        logo: DEFAULT_LOGOS.musicLogo3,
        builtinTune: 'silent',
        audioUrl: null,
      },
    ],
    currentSongIndex: 0,
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadData() {
    if (window.__INITIAL_LOVE_DATA__) {
      return clone(window.__INITIAL_LOVE_DATA__);
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.memories)) {
          if (!Array.isArray(parsed.songs)) parsed.songs = [];
          const s0 = parsed.songs.find((s) => s.id === 's0');
          if (!s0) {
            parsed.songs.unshift(clone(DEFAULT_DATA.songs[0]));
            parsed.currentSongIndex = 0;
          } else if (typeof s0.logo === 'string' && (s0.logo.startsWith('data:image/svg+xml') || s0.logo === 'assets/logo.png')) {
            s0.logo = 'logo.png';
          }
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not read localStorage:', e);
    }
    return clone(DEFAULT_DATA);
  }

  let appData = loadData();
  let currentLetterIndex = 0;
  let treeScene = null;
  let snowEnabled = true;

  function saveData() {
    if (window.__INITIAL_LOVE_DATA__) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (e) {
      showToast('⚠️ Dữ liệu hơi nặng để lưu tự động, bạn hãy dùng nút Tải file (.html) để lưu nhé!');
    }
  }

  // Toast helper
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  // Image compressor for uploaded photos
  function readAndCompressImage(file, maxSize = 900) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxSize || h > maxSize) {
            if (w > h) {
              h = Math.round((h * maxSize) / w);
              w = maxSize;
            } else {
              w = Math.round((w * maxSize) / h);
              h = maxSize;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // ---------------- Snowfall Canvas ----------------
  function initSnow() {
    const canvas = document.getElementById('snow-canvas');
    const ctx = canvas.getContext('2d');
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const flakes = Array.from({ length: 85 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 2.6,
      vy: 0.4 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 0.5,
      alpha: 0.35 + Math.random() * 0.55,
    }));

    window.addEventListener('resize', () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });

    function loop() {
      ctx.clearRect(0, 0, w, h);
      if (snowEnabled) {
        flakes.forEach((f) => {
          f.y += f.vy;
          f.x += f.vx + Math.sin(f.y * 0.015) * 0.25;
          if (f.y > h) {
            f.y = -5;
            f.x = Math.random() * w;
          }
          if (f.x > w) f.x = 0;
          if (f.x < 0) f.x = w;

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 245, 225, ${f.alpha})`;
          ctx.fill();
        });
      }
      requestAnimationFrame(loop);
    }
    loop();
  }

  // ---------------- Built-in Web Audio Music Box & HTML5 Audio ----------------
  class MusicPlayerController {
    constructor() {
      this.audio = new Audio();
      this.isPlaying = false;
      this.audioCtx = null;
      this.tuneTimer = null;
      this.noteIdx = 0;
      this.progressInterval = null;

      this.tunes = {
        codoidieu: [
          [293.66, 0.45], [349.23, 0.35], [440, 0.45], [523.25, 0.55],
          [493.88, 0.35], [440, 0.4], [392, 0.6],
          [329.63, 0.4], [392, 0.35], [440, 0.45], [392, 0.35],
          [349.23, 0.45], [329.63, 0.4], [293.66, 0.75],
          [261.63, 0.4], [329.63, 0.35], [392, 0.45], [440, 0.55],
          [392, 0.35], [349.23, 0.4], [329.63, 0.65],
        ],
        merry: [
          [392, 0.35], [523.25, 0.35], [523.25, 0.2], [587.33, 0.2], [523.25, 0.2], [493.88, 0.2],
          [440, 0.35], [440, 0.35], [440, 0.35], [587.33, 0.35], [587.33, 0.2], [659.25, 0.2],
          [587.33, 0.2], [523.25, 0.2], [493.88, 0.35], [392, 0.35], [392, 0.35],
          [659.25, 0.35], [659.25, 0.2], [698.46, 0.2], [659.25, 0.2], [587.33, 0.2],
          [523.25, 0.35], [440, 0.35], [392, 0.2], [392, 0.2], [440, 0.35], [587.33, 0.35], [493.88, 0.35], [523.25, 0.7],
        ],
        jingle: [
          [659.25, 0.25], [659.25, 0.25], [659.25, 0.5],
          [659.25, 0.25], [659.25, 0.25], [659.25, 0.5],
          [659.25, 0.25], [783.99, 0.25], [523.25, 0.35], [587.33, 0.2], [659.25, 0.7],
          [698.46, 0.25], [698.46, 0.25], [698.46, 0.35], [698.46, 0.2],
          [698.46, 0.25], [659.25, 0.25], [659.25, 0.25], [659.25, 0.25],
          [659.25, 0.25], [587.33, 0.25], [587.33, 0.25], [659.25, 0.25], [587.33, 0.45], [783.99, 0.5],
        ],
        silent: [
          [392, 0.5], [440, 0.25], [392, 0.35], [329.63, 0.8],
          [392, 0.5], [440, 0.25], [392, 0.35], [329.63, 0.8],
          [587.33, 0.6], [587.33, 0.35], [493.88, 0.8],
          [523.25, 0.6], [523.25, 0.35], [392, 0.8],
        ],
      };

      this.audio.addEventListener('ended', () => this.next());
      this.audio.addEventListener('timeupdate', () => {
        if (this.audio.duration) {
          const pct = (this.audio.currentTime / this.audio.duration) * 100;
          document.getElementById('progress-bar').style.width = `${pct}%`;
        }
      });
    }

    getCurrentSong() {
      if (!appData.songs.length) return null;
      if (appData.currentSongIndex >= appData.songs.length) {
        appData.currentSongIndex = 0;
      }
      return appData.songs[appData.currentSongIndex];
    }

    renderUI() {
      const song = this.getCurrentSong();
      const playerEl = document.getElementById('music-player');
      const playBtn = document.getElementById('btn-play-pause');

      if (!song) return;
      document.getElementById('song-title').textContent = song.title;
      document.getElementById('song-artist').textContent = song.artist || 'Nhạc kỷ niệm';
      document.getElementById('song-logo-img').src = song.logo || DEFAULT_LOGOS.musicLogo1;

      playBtn.textContent = this.isPlaying ? '⏸' : '▶';
      playerEl.classList.toggle('playing', this.isPlaying);

      this.renderPlaylist();
    }

    renderPlaylist() {
      const listEl = document.getElementById('playlist-list');
      listEl.innerHTML = '';
      appData.songs.forEach((s, idx) => {
        const li = document.createElement('li');
        li.className = 'playlist-item' + (idx === appData.currentSongIndex ? ' active' : '');
        li.innerHTML = `
          <img src="${s.logo || DEFAULT_LOGOS.musicLogo1}" alt="logo" />
          <div class="playlist-item-info">
            <div class="playlist-item-title">${escapeHtml(s.title)}</div>
            <div class="playlist-item-artist">${escapeHtml(s.artist || '')}</div>
          </div>
          <span>${idx === appData.currentSongIndex && this.isPlaying ? '🔊' : '♪'}</span>
        `;
        li.addEventListener('click', () => {
          this.selectSong(idx, true);
        });
        listEl.appendChild(li);
      });
    }

    stopBuiltinTune() {
      clearTimeout(this.tuneTimer);
      clearInterval(this.progressInterval);
    }

    playBuiltinNote(freq, dur) {
      if (!this.audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = new Ctx();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.95);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur);
    }

    startBuiltinTune(tuneKey) {
      this.stopBuiltinTune();
      const seq = this.tunes[tuneKey] || this.tunes.merry;
      this.noteIdx = 0;

      const step = () => {
        if (!this.isPlaying) return;
        const [freq, dur] = seq[this.noteIdx % seq.length];
        this.playBuiltinNote(freq, dur);
        const pct = ((this.noteIdx % seq.length) / seq.length) * 100;
        document.getElementById('progress-bar').style.width = `${pct}%`;
        this.noteIdx++;
        this.tuneTimer = setTimeout(step, dur * 1000);
      };
      step();
    }

    play() {
      const song = this.getCurrentSong();
      if (!song) return;
      this.isPlaying = true;
      if (song.audioUrl) {
        this.stopBuiltinTune();
        if (this.audio.src !== song.audioUrl) {
          this.audio.src = song.audioUrl;
        }
        this.audio.play().catch(() => {
          showToast('Bấm nút ▶ để bắt đầu phát nhạc nhé!');
        });
      } else {
        this.audio.pause();
        this.startBuiltinTune(song.builtinTune || 'merry');
      }
      this.renderUI();
    }

    pause() {
      this.isPlaying = false;
      this.audio.pause();
      this.stopBuiltinTune();
      this.renderUI();
    }

    toggle() {
      if (this.isPlaying) this.pause();
      else this.play();
    }

    selectSong(index, autoPlay = true) {
      this.pause();
      appData.currentSongIndex = index;
      saveData();
      document.getElementById('progress-bar').style.width = '0%';
      if (autoPlay) this.play();
      else this.renderUI();
    }

    next() {
      const nextIdx = (appData.currentSongIndex + 1) % appData.songs.length;
      this.selectSong(nextIdx, this.isPlaying);
    }

    prev() {
      const prevIdx = (appData.currentSongIndex - 1 + appData.songs.length) % appData.songs.length;
      this.selectSong(prevIdx, this.isPlaying);
    }
  }

  const player = new MusicPlayerController();

  // ---------------- Escape HTML ----------------
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------------- Effects (Floating Hearts & Sparkles) ----------------
  function spawnHearts(count = 7) {
    const container = document.getElementById('floating-hearts');
    const icons = ['❤️', '💖', '💕', '✨', '♥'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.className = 'floating-heart';
      el.textContent = icons[Math.floor(Math.random() * icons.length)];
      el.style.left = `${20 + Math.random() * 60}%`;
      el.style.bottom = `${15 + Math.random() * 25}%`;
      el.style.setProperty('--rot', `${(Math.random() - 0.5) * 40}deg`);
      el.style.animationDelay = `${i * 0.08}s`;
      container.appendChild(el);
      setTimeout(() => el.remove(), 2600);
    }
  }

  // ---------------- Two-Column Swipeable Letter Modal ----------------
  function openLetterModal(index) {
    if (!appData.memories.length) {
      showToast('Chưa có kỷ niệm nào. Hãy vào Tùy chỉnh để thêm ảnh nhé!');
      return;
    }
    currentLetterIndex = Math.max(0, Math.min(index, appData.memories.length - 1));
    renderLetterModal();
    document.getElementById('letter-modal').classList.remove('hidden');
    spawnHearts(4);
  }

  function closeLetterModal() {
    document.getElementById('letter-modal').classList.add('hidden');
  }

  function renderLetterModal() {
    const mem = appData.memories[currentLetterIndex];
    if (!mem) return;

    document.getElementById('modal-photo').src = mem.photo;
    document.getElementById('modal-date').textContent = mem.date || '';
    document.getElementById('modal-caption').textContent = mem.caption || '';
    document.getElementById('modal-recipient').textContent = appData.info.recipient || 'Em yêu';
    document.getElementById('modal-sender').textContent = appData.info.sender || 'Anh';
    document.getElementById('modal-title').textContent = mem.title || '';
    document.getElementById('modal-body').textContent = mem.body || '';
    document.getElementById('heart-count-label').textContent = `Thả tim (${mem.hearts || 0})`;

    const dotsEl = document.getElementById('letter-dots');
    dotsEl.innerHTML = '';
    appData.memories.forEach((_, idx) => {
      const dot = document.createElement('div');
      dot.className = 'letter-dot' + (idx === currentLetterIndex ? ' active' : '');
      dot.addEventListener('click', () => {
        currentLetterIndex = idx;
        renderLetterModal();
      });
      dotsEl.appendChild(dot);
    });
  }

  function navigateLetter(dir) {
    if (appData.memories.length <= 1) return;
    const card = document.getElementById('letter-card');
    card.classList.add(dir > 0 ? 'swipe-out-left' : 'swipe-out-right');

    setTimeout(() => {
      currentLetterIndex = (currentLetterIndex + dir + appData.memories.length) % appData.memories.length;
      renderLetterModal();
      card.classList.remove('swipe-out-left', 'swipe-out-right');
      card.style.transform = '';
      card.style.opacity = '';
    }, 220);
  }

  function initSwipeOnLetterCard() {
    const card = document.getElementById('letter-card');
    let startX = 0;
    let deltaX = 0;
    let dragging = false;

    card.addEventListener('pointerdown', (e) => {
      // Allow selecting text inside letter-body or clicking buttons without dragging
      if (e.target.closest('button') || e.target.closest('.letter-body')) return;
      dragging = true;
      startX = e.clientX;
      deltaX = 0;
      card.classList.add('dragging');
    });

    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      deltaX = e.clientX - startX;
      const rot = deltaX * 0.035;
      const opacity = Math.max(0.45, 1 - Math.abs(deltaX) / 480);
      card.style.transform = `translateX(${deltaX}px) rotate(${rot}deg)`;
      card.style.opacity = opacity;
    });

    window.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove('dragging');
      if (Math.abs(deltaX) > 75 && appData.memories.length > 1) {
        const dir = deltaX < 0 ? 1 : -1;
        navigateLetter(dir);
      } else {
        card.style.transform = '';
        card.style.opacity = '';
      }
      deltaX = 0;
    });
  }

  // ---------------- Studio / Customise Drawer ----------------
  function renderHeaderInfo() {
    document.getElementById('header-title').textContent = appData.info.title || 'Gửi em, mùa Noel ấm áp';
    document.getElementById('header-subtitle').textContent = appData.info.subtitle || '';
    document.getElementById('letter-count').textContent = appData.memories.length;

    document.getElementById('info-recipient').value = appData.info.recipient || '';
    document.getElementById('info-sender').value = appData.info.sender || '';
    document.getElementById('info-title').value = appData.info.title || '';
    document.getElementById('info-subtitle').value = appData.info.subtitle || '';
  }

  function renderStudioMemories() {
    const list = document.getElementById('studio-memory-list');
    list.innerHTML = '';
    appData.memories.forEach((mem, idx) => {
      const item = document.createElement('div');
      item.className = 'studio-item';
      item.innerHTML = `
        <img src="${mem.photo}" alt="thumb" />
        <div class="studio-item-info">
          <h4>${escapeHtml(mem.caption)}</h4>
          <p>${escapeHtml(mem.title)} • ${escapeHtml(mem.date)}</p>
        </div>
        <div class="studio-item-actions">
          <button class="icon-btn" data-action="view" title="Xem thử">👁️</button>
          <button class="icon-btn" data-action="edit" title="Sửa">✏️</button>
          <button class="icon-btn" data-action="delete" title="Xóa">🗑️</button>
        </div>
      `;
      item.querySelector('[data-action="view"]').onclick = () => openLetterModal(idx);
      item.querySelector('[data-action="edit"]').onclick = () => openMemoryForm(mem);
      item.querySelector('[data-action="delete"]').onclick = () => {
        if (appData.memories.length <= 1) {
          showToast('Hãy giữ lại ít nhất 1 kỷ niệm trên cây thông nhé!');
          return;
        }
        appData.memories.splice(idx, 1);
        syncAll();
        showToast('Đã xóa kỷ niệm!');
      };
      list.appendChild(item);
    });
  }

  function renderStudioSongs() {
    const list = document.getElementById('studio-song-list');
    list.innerHTML = '';
    appData.songs.forEach((song, idx) => {
      const item = document.createElement('div');
      item.className = 'studio-item';
      item.innerHTML = `
        <img src="${song.logo || DEFAULT_LOGOS.musicLogo1}" alt="logo" />
        <div class="studio-item-info">
          <h4>${escapeHtml(song.title)}</h4>
          <p>${escapeHtml(song.artist || '')}</p>
        </div>
        <div class="studio-item-actions">
          <button class="icon-btn" data-action="play" title="Nghe thử">▶</button>
          <button class="icon-btn" data-action="delete" title="Xóa">🗑️</button>
        </div>
      `;
      item.querySelector('[data-action="play"]').onclick = () => player.selectSong(idx, true);
      item.querySelector('[data-action="delete"]').onclick = () => {
        if (appData.songs.length <= 1) {
          showToast('Cần giữ lại ít nhất 1 bài hát!');
          return;
        }
        appData.songs.splice(idx, 1);
        if (appData.currentSongIndex >= appData.songs.length) appData.currentSongIndex = 0;
        saveData();
        player.renderUI();
        renderStudioSongs();
        showToast('Đã xóa bài hát');
      };
      list.appendChild(item);
    });
  }

  let pendingMemoryPhoto = '';
  function openMemoryForm(mem = null) {
    const form = document.getElementById('memory-form');
    form.classList.remove('hidden');
    if (mem) {
      document.getElementById('edit-memory-id').value = mem.id;
      document.getElementById('form-caption').value = mem.caption;
      document.getElementById('form-date').value = mem.date;
      document.getElementById('form-title').value = mem.title;
      document.getElementById('form-body').value = mem.body;
      pendingMemoryPhoto = mem.photo;
      document.getElementById('form-photo-preview').src = mem.photo;
      document.getElementById('form-photo-preview').classList.remove('hidden');
      document.getElementById('form-photo-placeholder').classList.add('hidden');
    } else {
      document.getElementById('edit-memory-id').value = '';
      form.reset();
      pendingMemoryPhoto = DEFAULT_LOGOS.cocoa;
      document.getElementById('form-photo-preview').classList.add('hidden');
      document.getElementById('form-photo-placeholder').classList.remove('hidden');
    }
  }

  function syncAll() {
    saveData();
    renderHeaderInfo();
    renderStudioMemories();
    renderStudioSongs();
    player.renderUI();
    if (treeScene) {
      treeScene.setMemories(appData.memories);
    }
  }

  function setRecipientMode(enabled) {
    appData.recipientMode = enabled;
    document.getElementById('btn-open-studio').classList.toggle('hidden', enabled);
    document.getElementById('btn-exit-preview').classList.toggle('hidden', !enabled || Boolean(window.__INITIAL_LOVE_DATA__));
    if (enabled) {
      document.getElementById('studio-drawer').classList.add('hidden');
    }
  }

  // Export standalone HTML file with embedded CSS, JS, and user's customized data
  async function exportGiftHtml() {
    showToast('⏳ Đang đóng gói món quà...');
    try {
      const cssText = await fetch('style.css').then((r) => r.text());
      const treeJs = await Promise.resolve('').then((r) => r.text());
      const appJs = await fetch('script.js').then((r) => r.text());

      const exportData = clone(appData);
      exportData.recipientMode = true;

      const docClone = document.documentElement.cloneNode(true);
      // Clean transient modals
      docClone.querySelector('#studio-drawer').classList.add('hidden');
      docClone.querySelector('#letter-modal').classList.add('hidden');
      docClone.querySelector('#toast').classList.add('hidden');

      // Remove external CSS/JS links & replace with inline
      const head = docClone.querySelector('head');
      const cssLink = head.querySelector('link[href="style.css"]');
      if (cssLink) cssLink.remove();
      const styleTag = document.createElement('style');
      styleTag.textContent = cssText;
      head.appendChild(styleTag);

      const body = docClone.querySelector('body');
      body.querySelectorAll('script[src="script.js"]').forEach((s) => s.remove());

      const dataScript = document.createElement('script');
      dataScript.textContent = `window.__INITIAL_LOVE_DATA__ = ${JSON.stringify(exportData)};`;
      body.appendChild(dataScript);

      const treeScript = document.createElement('script');
      treeScript.textContent = treeJs;
      body.appendChild(treeScript);

      const appScript = document.createElement('script');
      appScript.textContent = appJs;
      body.appendChild(appScript);

      const htmlOut = '<!DOCTYPE html>\n' + docClone.outerHTML;
      const blob = new Blob([htmlOut], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Qua-Giang-Sinh-Gui-${(appData.info.recipient || 'Em').replace(/\s+/g, '-')}.html`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('🎁 Đã tải xong file quà tặng! Bạn có thể gửi file này cho người yêu.');
    } catch (err) {
      console.error(err);
      showToast('⚠️ Để xuất file tự động, hãy mở web qua server local (hoặc lưu trực tiếp trên trình duyệt).');
    }
  }

  // ---------------- Bind All Events ----------------
  function bindEvents() {
    // Top actions
    document.getElementById('btn-open-letters').onclick = () => openLetterModal(0);

    document.getElementById('btn-toggle-rotate').onclick = (e) => {
      const btn = e.currentTarget;
      const nextState = !treeScene.autoRotate;
      treeScene.setAutoRotate(nextState);
      btn.classList.toggle('active', nextState);
      btn.querySelector('.btn-text').textContent = nextState ? 'Đang quay' : 'Đã dừng';
    };

    document.getElementById('btn-toggle-snow').onclick = (e) => {
      snowEnabled = !snowEnabled;
      e.currentTarget.classList.toggle('active', snowEnabled);
    };

    document.getElementById('btn-open-studio').onclick = () => {
      document.getElementById('studio-drawer').classList.remove('hidden');
    };
    document.getElementById('btn-close-studio').onclick = () => {
      document.getElementById('studio-drawer').classList.add('hidden');
    };

    // Music controls
    document.getElementById('btn-play-pause').onclick = () => player.toggle();
    document.getElementById('btn-next-song').onclick = () => player.next();
    document.getElementById('btn-prev-song').onclick = () => player.prev();
    document.getElementById('btn-playlist-toggle').onclick = () => {
      document.getElementById('playlist-popover').classList.toggle('hidden');
    };
    document.getElementById('btn-close-playlist').onclick = () => {
      document.getElementById('playlist-popover').classList.add('hidden');
    };
    document.getElementById('btn-quick-add-song').onclick = () => {
      document.getElementById('playlist-popover').classList.add('hidden');
      document.getElementById('studio-drawer').classList.remove('hidden');
      document.querySelector('[data-tab="tab-music"]').click();
    };

    // Letter modal controls
    document.getElementById('btn-close-letter').onclick = closeLetterModal;
    document.getElementById('btn-prev-letter').onclick = () => navigateLetter(-1);
    document.getElementById('btn-next-letter').onclick = () => navigateLetter(1);
    document.getElementById('letter-modal').addEventListener('click', (e) => {
      if (e.target.id === 'letter-modal') closeLetterModal();
    });

    // Fun buttons inside letter modal
    document.getElementById('btn-send-heart').onclick = () => {
      const mem = appData.memories[currentLetterIndex];
      mem.hearts = (mem.hearts || 0) + 1;
      document.getElementById('heart-count-label').textContent = `Thả tim (${mem.hearts})`;
      saveData();
      spawnHearts(8);
    };

    document.getElementById('btn-sparkle-burst').onclick = () => {
      spawnHearts(12);
      showToast('✨ Gửi ngàn điều lấp lánh đến người thương!');
    };

    document.getElementById('btn-zoom-photo').onclick = () => {
      const mem = appData.memories[currentLetterIndex];
      if (!mem) return;
      document.getElementById('lightbox-img').src = mem.photo;
      document.getElementById('photo-lightbox').classList.remove('hidden');
    };

    document.getElementById('btn-close-lightbox').onclick = () => {
      document.getElementById('photo-lightbox').classList.add('hidden');
    };

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      const modalOpen = !document.getElementById('letter-modal').classList.contains('hidden');
      if (!modalOpen) return;
      if (e.key === 'Escape') closeLetterModal();
      if (e.key === 'ArrowRight') navigateLetter(1);
      if (e.key === 'ArrowLeft') navigateLetter(-1);
    });

    // Studio tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
      });
    });

    // Memory form
    document.getElementById('btn-new-memory').onclick = () => openMemoryForm(null);
    document.getElementById('btn-cancel-memory').onclick = () => {
      document.getElementById('memory-form').classList.add('hidden');
    };

    document.getElementById('memory-upload-box').onclick = () => {
      document.getElementById('form-photo-input').click();
    };

    document.getElementById('form-photo-input').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      pendingMemoryPhoto = await readAndCompressImage(file, 900);
      const preview = document.getElementById('form-photo-preview');
      preview.src = pendingMemoryPhoto;
      preview.classList.remove('hidden');
      document.getElementById('form-photo-placeholder').classList.add('hidden');
    };

    document.getElementById('memory-form').onsubmit = (e) => {
      e.preventDefault();
      const editId = document.getElementById('edit-memory-id').value;
      const newMem = {
        id: editId || 'm_' + Date.now(),
        caption: document.getElementById('form-caption').value.trim(),
        date: document.getElementById('form-date').value.trim() || '25.12.2026',
        title: document.getElementById('form-title').value.trim(),
        body: document.getElementById('form-body').value.trim(),
        photo: pendingMemoryPhoto || DEFAULT_LOGOS.cocoa,
        hearts: 1,
      };

      if (editId) {
        const idx = appData.memories.findIndex((m) => m.id === editId);
        if (idx >= 0) {
          newMem.hearts = appData.memories[idx].hearts || 1;
          appData.memories[idx] = newMem;
        }
      } else {
        appData.memories.push(newMem);
      }

      document.getElementById('memory-form').classList.add('hidden');
      syncAll();
      showToast('🎄 Đã treo ảnh kỷ niệm lên cây thông!');
    };

    // Music upload form
    let pendingAudioData = null;
    let pendingSongLogo = null;

    document.getElementById('song-file-input').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      document.getElementById('song-file-name').textContent = file.name;
      pendingAudioData = await readFileAsDataUrl(file);
    };

    document.getElementById('song-logo-input').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      document.getElementById('song-logo-name').textContent = file.name;
      pendingSongLogo = await readAndCompressImage(file, 300);
    };

    document.getElementById('music-form').onsubmit = (e) => {
      e.preventDefault();
      if (!pendingAudioData) {
        showToast('Hãy chọn một file nhạc (MP3/WAV/M4A) trước nhé!');
        return;
      }
      const newSong = {
        id: 's_' + Date.now(),
        title: document.getElementById('song-name-input').value.trim(),
        artist: document.getElementById('song-artist-input').value.trim() || 'Dành tặng người thương',
        logo: pendingSongLogo || DEFAULT_LOGOS.musicLogo3,
        audioUrl: pendingAudioData,
        builtinTune: null,
      };
      appData.songs.push(newSong);
      e.target.reset();
      document.getElementById('song-file-name').textContent = 'Chưa chọn file';
      document.getElementById('song-logo-name').textContent = 'Dùng logo mặc định nếu trống';
      pendingAudioData = null;
      pendingSongLogo = null;

      saveData();
      renderStudioSongs();
      player.selectSong(appData.songs.length - 1, true);
      showToast('🎵 Đã thêm bài hát & logo mới!');
    };

    // General info save
    document.getElementById('btn-save-info').onclick = () => {
      appData.info.recipient = document.getElementById('info-recipient').value.trim() || 'Em yêu';
      appData.info.sender = document.getElementById('info-sender').value.trim() || 'Anh';
      appData.info.title = document.getElementById('info-title').value.trim() || 'Gửi em, mùa Noel ấm áp';
      appData.info.subtitle = document.getElementById('info-subtitle').value.trim();
      syncAll();
      showToast('💌 Đã lưu thông tin lá thư!');
    };

    // Preview & Export
    document.getElementById('btn-preview-recipient').onclick = () => {
      setRecipientMode(true);
      showToast('👁️ Đang xem ở chế độ Người nhận');
    };
    document.getElementById('btn-exit-preview').onclick = () => {
      setRecipientMode(false);
      showToast('✏️ Đã quay lại chế độ chỉnh sửa');
    };
    document.getElementById('btn-export-html').onclick = exportGiftHtml;

    document.getElementById('btn-reset-default').onclick = () => {
      localStorage.removeItem(STORAGE_KEY);
      appData = clone(DEFAULT_DATA);
      syncAll();
      showToast('↺ Đã khôi phục dữ liệu mẫu ban đầu');
    };
  }

  // ---------------- Init ----------------
  window.addEventListener('DOMContentLoaded', () => {
    initSnow();
    initSwipeOnLetterCard();
    bindEvents();

    treeScene = new window.ChristmasTreeScene(
      document.getElementById('scene-container'),
      (memoryIndex) => openLetterModal(memoryIndex)
    );

    syncAll();
    setRecipientMode(Boolean(appData.recipientMode));
  });
})();
