/* AQUA KARAKURI No.004 — 3Dシーン（three.js r160 / UMD）
 * 立体で理解した方がよい問題だけを3Dにする。モデルはすべてプリミティブから
 * 組み立て、水はシェーダで波打たせる。外部素材・有料アセットは使わない。
 */
(function () {
  if (typeof THREE === 'undefined') { window.AQUA_3D_ERROR = 'three.js が読み込まれていません'; return; }
  const M = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.52, metalness: 0.06 }, o || {}));
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xcdf2ff, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const steel = M(0x9fb9c8, { metalness: 0.6, roughness: 0.35 });
  const gold = M(0xe8b53c, { metalness: 0.75, roughness: 0.28 });
  const blue = M(0x2f9fd6);
  const paleBlue = M(0x8fd8f0);

  function box(w, h, d, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = false; return m; }
  function cyl(rt, rb, h, mat, seg) { return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 28), mat); }
  function sph(r, mat, seg) { return new THREE.Mesh(new THREE.SphereGeometry(r, seg || 24, seg ? seg / 2 : 16), mat); }

  function waterMesh(w, d, seg) {
    const geo = new THREE.PlaneGeometry(w, d, seg || 30, seg || 30);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uDeep: { value: new THREE.Color(0x0a5f96) }, uShallow: { value: new THREE.Color(0x86e6f8) }, uOpacity: { value: 0.86 } },
      vertexShader: 'uniform float uTime; varying vec3 vN; varying vec2 vUv; void main(){ vec3 p=position; p.z+=sin(p.x*2.2+uTime*1.5)*0.035+sin(p.y*2.7-uTime*1.1)*0.028; vUv=uv; vN=normalize(vec3(0.22*cos(p.x*2.2+uTime*1.5),0.22*cos(p.y*2.7-uTime*1.1),1.0)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);} ',
      fragmentShader: 'uniform vec3 uDeep; uniform vec3 uShallow; uniform float uOpacity; varying vec3 vN; varying vec2 vUv; void main(){ float f=clamp(vN.z*0.55+0.45,0.0,1.0); vec3 c=mix(uDeep,uShallow,pow(f,2.6)); float edge=smoothstep(0.0,0.12,vUv.x)*smoothstep(1.0,0.88,vUv.x)*smoothstep(0.0,0.12,vUv.y)*smoothstep(1.0,0.88,vUv.y); gl_FragColor=vec4(c+edge*0.09,uOpacity);} ',
      transparent: true, side: THREE.FrontSide, depthWrite: false
    });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.userData.shader = mat;
    return m;
  }

  function waterDisc(radius, seg) {
    const geo = new THREE.CircleGeometry(radius, seg || 48);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uDeep: { value: new THREE.Color(0x0a6aa0) }, uShallow: { value: new THREE.Color(0x9cefff) } },
      vertexShader: 'uniform float uTime; varying vec3 vN; void main(){ vec3 p=position; p.z += sin(p.x*2.6+uTime*1.9)*0.013 + sin(p.y*3.1-uTime*1.4)*0.011; vN = normalize(vec3(0.16*cos(p.x*2.6+uTime*1.9), 0.16*cos(p.y*3.1-uTime*1.4), 1.0)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);} ',
      fragmentShader: 'uniform vec3 uDeep; uniform vec3 uShallow; varying vec3 vN; void main(){ float f=clamp(vN.z,0.0,1.0); vec3 c=mix(uDeep,uShallow,pow(f,3.0)); gl_FragColor=vec4(c,1.0);} ',
      side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.userData.shader = mat; return m;
  }

  function waterBox(w, h, d, opacity) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uTop: { value: new THREE.Color(0x9ae9fb) }, uBottom: { value: new THREE.Color(0x0b5c92) }, uOp: { value: opacity === undefined ? 0.7 : opacity } },
      vertexShader: 'varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
      fragmentShader: 'uniform vec3 uTop; uniform vec3 uBottom; uniform float uOp; varying vec3 vPos; void main(){ float t=clamp(vPos.y*0.6+0.5,0.0,1.0); vec3 c=mix(uBottom,uTop,pow(t,1.4)); gl_FragColor=vec4(c,uOp);} ',
      transparent: true, depthWrite: false, side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.userData.shader = mat;
    return m;
  }

  function tube(points, radius, mat) {
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 6), radius, 10, false), mat);
  }

  function gearMesh(r, thick, teeth) {
    const shape = new THREE.Shape();
    const n = teeth || 10, tip = r, root = r * 0.78;
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2, rad = (i % 4 === 0 || i % 4 === 1) ? tip : root;
      const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.34, 0, Math.PI * 2, true); shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelSize: thick * 0.25, bevelThickness: thick * 0.2, bevelSegments: 2, curveSegments: 8 });
    geo.center();
    return new THREE.Mesh(geo, gold);
  }

  function sparkle(color, n, size) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = 0; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = 0; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: color || 0xaef2ff, size: size || 0.06, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, mat);
    pts.userData.dir = Array.from({ length: n }, () => new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.6 + 0.2, (Math.random() - 0.5) * 2).normalize());
    pts.userData.t = 0;
    return pts;
  }

  function backdrop(scene, top, bottom) {
    const geo = new THREE.SphereGeometry(40, 24, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uTop: { value: new THREE.Color(top || 0xe8fbff) }, uBottom: { value: new THREE.Color(bottom || 0xbfe4f4) } },
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
      fragmentShader: 'uniform vec3 uTop; uniform vec3 uBottom; varying vec3 vP; void main(){ float t=clamp(vP.y/40.0*0.5+0.5,0.0,1.0); gl_FragColor=vec4(mix(uBottom,uTop,pow(t,1.2)),1.0);} '
    });
    return new THREE.Mesh(geo, mat);
  }

  /* ---------------- 各シーン ---------------- */
  const AQUA_3D = {};

  AQUA_3D.wheel = k => {
    const g = new THREE.Group(), s = k.stage;
    const tankW = 2.4, tankH = 2.4;
    const tank = box(tankW, tankH, 1.6, glassMat); tank.position.set(-1.6, tankH / 2, 0); g.add(tank);
    const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(tankW, tankH, 1.6)), new THREE.LineBasicMaterial({ color: 0x6fc6e8 })); rim.position.copy(tank.position); g.add(rim);
    const w = waterBox(tankW - 0.06, 1, 1.54, 0.72); w.position.set(-1.6, 0.5, 0); g.add(w);
    const surf = waterMesh(tankW - 0.06, 1.54, 18); surf.position.set(-1.6, 1.0, 0); g.add(surf);
    const outlet = cyl(0.11, 0.11, 0.9, steel); outlet.rotation.z = Math.PI / 2; outlet.position.set(-0.35, s.outlet, 0); g.add(outlet);
    const wheel = new THREE.Group();
    const rimT = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 12, 40), steel); wheel.add(rimT);
    for (let i = 0; i < 10; i++) {
      const pad = box(0.09, 0.34, 0.44, paleBlue); pad.position.set(Math.cos(i / 10 * Math.PI * 2) * 0.58, Math.sin(i / 10 * Math.PI * 2) * 0.58, 0); pad.rotation.z = i / 10 * Math.PI * 2; wheel.add(pad);
    }
    const hub = cyl(0.12, 0.12, 0.5, gold); hub.rotation.x = Math.PI / 2; wheel.add(hub);
    for (let i = 0; i < 6; i++) { const sp = box(0.05, 1.16, 0.05, steel); sp.rotation.z = i / 6 * Math.PI; wheel.add(sp); }
    wheel.position.set(0.7, s.outlet + 0.62, 0); g.add(wheel);
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xbdf3ff, transparent: true, opacity: 0.8 });
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.075, 1, 12), jetMat);
    jet.rotation.z = Math.PI / 2.6; g.add(jet);
    const splash = sparkle(0xd8f9ff, 26, 0.05); splash.position.set(0.32, s.outlet, 0); g.add(splash);
    const gauge = new THREE.Group();
    const dial = cyl(0.16, 0.16, 0.05, M(0xf4fbff)); dial.rotation.x = Math.PI / 2; gauge.add(dial);
    const needle = box(0.02, 0.13, 0.02, M(0xd24a3f)); needle.position.set(0, 0.06, 0.03); gauge.add(needle);
    gauge.position.set(-2.5, 1.9, 0.9); g.add(gauge);
    let spin = 0;
    return {
      group: g, camera: { pos: [3.0, 2.2, 4.5], look: [0, 1.05, 0] },
      update(v, r, dt, t) {
        const dh = Math.max(0, v.h - s.outlet), speed = Math.sqrt(2 * AQUA_G * dh);
        const hgt = Math.min(tankH - 0.08, Math.max(0.05, v.h));
        w.scale.y = hgt; w.position.y = hgt / 2;
        surf.position.y = hgt;
        surf.userData.shader.uniforms.uTime.value = t;
        jet.visible = dh > 0.002;
        if (jet.visible) {
          const len = 0.95;
          jet.scale.set(1, len, 1);
          jet.rotation.z = Math.PI / 2.6;
          jet.position.set(0.02, s.outlet + 0.2, 0);
          jet.material.opacity = 0.55 + Math.min(0.4, speed / 10);
        }
        spin += speed * dt * 1.6;
        wheel.rotation.z = spin;
        needle.rotation.z = Math.min(1.35, speed / 9 * 1.35);
        splash.userData.t += dt; splash.userData.shader; animateSpark(splash, dt, 0.9);
      },
      celebrate: () => burst(g, 0.7, s.outlet + 0.6, 0)
    };
  };

  AQUA_3D.twinwheel = k => {
    const g = new THREE.Group();
    const tank = box(1.4, 2.2, 1.2, glassMat); tank.position.set(0, 1.1, 0); g.add(tank);
    const w = waterBox(1.36, 1, 1.16, 0.7); w.position.set(0, 0.5, 0); g.add(w);
    const surf = waterMesh(1.36, 1.16, 14); surf.position.y = 1.0; g.add(surf);
    const wheels = [];
    [-1.9, 1.9].forEach((x, i) => {
      const pipe = tube([new THREE.Vector3(x < 0 ? -0.7 : 0.7, 1.5, 0), new THREE.Vector3(x * 0.55, 1.5, 0), new THREE.Vector3(x, 0.75, 0)], 0.09, steel);
      g.add(pipe);
      const wheel = new THREE.Group();
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 10, 32), steel));
      for (let j = 0; j < 8; j++) { const pad = box(0.08, 0.28, 0.36, paleBlue); pad.position.set(Math.cos(j / 8 * 6.283) * 0.48, Math.sin(j / 8 * 6.283) * 0.48, 0); pad.rotation.z = j / 8 * 6.283; wheel.add(pad); }
      wheel.position.set(x, 0.75, 0); g.add(wheel); wheels.push(wheel);
      const jm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.6, 8), new THREE.MeshBasicMaterial({ color: 0xa8ecff, transparent: true, opacity: 0.8 }));
      jm.rotation.z = Math.PI / 2; jm.position.set(x * 0.82, 0.95, 0); g.add(jm);
    });
    let a = 0, b = 0;
    return {
      group: g, camera: { pos: [0, 2.8, 6.4], look: [0, 1.1, 0] },
      update(v, r, dt, t) {
        surf.userData.shader.uniforms.uTime.value = t;
        a += v.l * dt * 0.08; b += v.r * dt * 0.08;
        wheels[0].rotation.z = a; wheels[1].rotation.z = b;
      },
      celebrate: () => burst(g, 0, 1.6, 0)
    };
  };

  AQUA_3D.bucket = k => {
    const g = new THREE.Group();
    const tap = new THREE.Group();
    const pipe = tube([new THREE.Vector3(-1.6, 1.9, 0), new THREE.Vector3(-0.4, 1.9, 0), new THREE.Vector3(-0.4, 1.5, 0)], 0.1, steel); g.add(pipe);
    const valve = gearMesh(0.22, 0.08, 8); valve.position.set(-0.9, 2.12, 0); g.add(valve);
    const bucket = cyl(0.55, 0.42, 0.75, M(0xd9edf6, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    bucket.position.set(0.1, 0.38, 0); g.add(bucket);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.03, 8, 30), steel); ring.rotation.x = Math.PI / 2; ring.position.set(0.1, 0.76, 0); g.add(ring);
    const inner = waterBox(0.9, 1, 0.9, 0.78); inner.position.set(0.1, 0.35, 0); g.add(inner);
    const surf = waterMesh(0.86, 0.86, 12); surf.position.set(0.1, 0.6, 0); g.add(surf);
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.9, 10), new THREE.MeshBasicMaterial({ color: 0x9fe9ff, transparent: true, opacity: 0.85 })); stream.position.set(-0.4, 1.0, 0); g.add(stream);
    const tap2 = box(0.06, 0.06, 0.06, gold);
    return {
      group: g, camera: { pos: [2.2, 1.9, 4.2], look: [0, 0.8, 0] },
      update(v, r, dt, t) {
        surf.userData.shader.uniforms.uTime.value = t;
        const q = 0.06 * v.open, total = Math.min(12, q * 4), frac = total / 12;
        inner.scale.y = Math.max(0.02, frac); inner.position.y = 0.02 + 0.7 * Math.max(0.02, frac) / 2;
        surf.position.y = 0.02 + 0.7 * Math.max(0.02, frac);
        stream.visible = v.open > 0; stream.scale.y = 0.4 + v.open / 100 * 0.9; valve.rotation.z = v.open / 100 * 4;
      },
      celebrate: () => burst(g, 0.1, 0.9, 0)
    };
  };

  AQUA_3D.piston = k => {
    const g = new THREE.Group();
    const mk = (x, r, color) => {
      const c = cyl(r, r, 1.5, glassMat, 24); c.position.set(x, 0.75, 0); g.add(c);
      const w = waterBox(r * 1.9, 1, r * 1.9, 0.65); w.position.set(x, 0.55, 0); g.add(w);
      const p = cyl(r * 0.94, r * 0.94, 0.12, M(color)); p.position.set(x, 1.05, 0); g.add(p);
      const rod = cyl(0.06, 0.06, 0.7, steel); rod.position.set(x, 1.45, 0); g.add(rod);
      return { p, rod, w };
    };
    const a = mk(-1.6, 0.26, 0xbfe8f5), b = mk(1.5, 0.54, 0xbfe8f5);
    const load = box(0.7, 0.5, 0.7, M(0xd9a23c)); load.position.set(1.5, 2.35, 0); g.add(load);
    const arrowF = new THREE.Group();
    const shaft = cyl(0.035, 0.035, 0.5, M(0xe0553f)); shaft.rotation.x = Math.PI / 2; arrowF.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 12), M(0xe0553f)); tip.rotation.x = -Math.PI / 2; tip.position.z = 0.3; arrowF.add(tip);
    arrowF.position.set(-1.6, 1.95, 0); g.add(arrowF);
    return {
      group: g, camera: { pos: [2.6, 3.0, 5.4], look: [0, 1.2, 0] },
      update(v, r, dt, t) {
        const out = v.f * 4, lift = Math.min(0.55, out / 40 * 0.45);
        a.p.position.y = 1.05 + Math.min(0.4, v.f / 30 * 0.35);
        b.p.position.y = 1.05 + lift; b.rod.position.y = 1.45 + lift;
        load.position.y = 2.35 + lift;
        arrowF.scale.setScalar(0.6 + v.f / 30);
        b.w.scale.y = 0.9 - lift * 0.4;
      },
      celebrate: () => burst(g, 1.5, 2.7, 0)
    };
  };

  AQUA_3D.hilltank = k => {
    const g = new THREE.Group();
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.7, 32), M(0x7cc28a));
    hill.position.set(-0.4, 0.15, 0); g.add(hill);
    const tank = cyl(0.85, 0.85, 1.4, glassMat); tank.position.set(-1.7, 1.2, 0); g.add(tank);
    const w = waterBox(1.6, 1, 1.6, 0.7); w.position.set(-1.7, 0.85, 0); g.add(w);
    const surf = waterMesh(1.6, 1.6, 14); surf.position.set(-1.7, 1.5, 0); g.add(surf);
    const pipe = tube([new THREE.Vector3(-1.7, 0.6, 0), new THREE.Vector3(-0.6, 0.55, 0), new THREE.Vector3(0.8, 0.4, 0), new THREE.Vector3(1.9, 0.25, 0)], 0.09, steel); g.add(pipe);
    const bed = box(1.8, 0.25, 1.2, M(0x8a6642)); bed.position.set(2.0, 0.12, 0); g.add(bed);
    const flowers = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const x = 1.4 + (i % 4) * 0.4, z = -0.35 + Math.floor(i / 4) * 0.7;
      const stem = cyl(0.02, 0.02, 0.35, M(0x3f8f4a)); stem.position.set(x, 0.42, z); flowers.add(stem);
      const head = sph(0.1, M(i % 2 ? 0xf07aa8 : 0xf6d34e)); head.position.set(x, 0.62, z); flowers.add(head);
    }
    g.add(flowers);
    const drops = sparkle(0xc8f5ff, 16, 0.04); drops.position.set(1.9, 0.3, 0); g.add(drops);
    return {
      group: g, camera: { pos: [3.4, 2.6, 5.2], look: [0, 1.0, 0] },
      update(v, r, dt, t) {
        surf.userData.shader.uniforms.uTime.value = t;
        const hh = Math.min(1.38, Math.max(0.05, v.h * 0.28)); // 6m -> 1.4
        w.scale.y = hh; w.position.y = hh / 2;
        surf.position.y = hh;
        const flowing = v.h > 3.05;
        drops.visible = flowing; if (flowing) animateSpark(drops, dt, 0.4);
      },
      celebrate: () => burst(g, 2.0, 0.8, 0)
    };
  };

  AQUA_3D.utube = k => {
    const g = new THREE.Group();
    const left = cyl(0.34, 0.34, 1.9, glassMat), right = cyl(0.34, 0.34, 1.9, glassMat);
    left.position.set(-0.85, 1.1, 0); right.position.set(0.85, 1.1, 0); g.add(left, right);
    const bottom = tube([new THREE.Vector3(-0.85, 0.22, 0), new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0.85, 0.22, 0)], 0.34, glassMat); g.add(bottom);
    const wl = waterBox(0.6, 1, 0.6, 0.72), wr = waterBox(0.6, 1, 0.6, 0.72);
    wl.position.set(-0.85, 1.1, 0); wr.position.set(0.85, 1.1, 0); g.add(wl, wr);
    const sl = waterMesh(0.6, 0.6, 10), sr = waterMesh(0.6, 0.6, 10);
    sl.position.set(-0.85, 1.1, 0); sr.position.set(0.85, 1.1, 0); g.add(sl, sr);
    const valve = gearMesh(0.16, 0.06, 8); valve.position.set(0, 0.35, 0.42); g.add(valve);
    let curL = 0.5, curR = 0.5;
    return {
      group: g, camera: { pos: [1.6, 2.2, 4.6], look: [0, 1.1, 0] },
      update(v, r, dt, t) {
        sl.userData.shader.uniforms.uTime.value = t; sr.userData.shader.uniforms.uTime.value = t;
        const targetL = Math.max(0.04, v.l / 100), targetR = Math.max(0.04, v.r / 100);
        curL += (targetL - curL) * Math.min(1, dt * 4); curR += (targetR - curR) * Math.min(1, dt * 4);
        wl.scale.y = curL * 1.8; wl.position.y = curL * 0.9;
        wr.scale.y = curR * 1.8; wr.position.y = curR * 0.9;
        sl.position.y = curL * 1.8; sr.position.y = curR * 1.8;
        valve.rotation.z = (v.open === '開' || v.open === 1) ? Math.PI / 4 : 0;
      },
      celebrate: () => burst(g, 0, 1.7, 0)
    };
  };

  AQUA_3D.siphon = k => {
    const g = new THREE.Group();
    const tank = box(1.8, 1.8, 1.4, glassMat); tank.position.set(-1.6, 0.9, 0); g.add(tank);
    const w = waterBox(1.74, 1, 1.34, 0.7); w.position.set(-1.6, 0.5, 0); g.add(w);
    const surf = waterMesh(1.74, 1.34, 14); surf.position.set(-1.6, 1.0, 0); g.add(surf);
    const crest = 2.05;
    const path = [new THREE.Vector3(-1.6, 0.7, 0), new THREE.Vector3(-1.2, crest, 0), new THREE.Vector3(0.4, crest, 0), new THREE.Vector3(0.9, 0.6, 0), new THREE.Vector3(1.1, 0.2, 0)];
    const pipe = tube(path, 0.09, steel); g.add(pipe);
    const inner = tube(path, 0.055, new THREE.MeshBasicMaterial({ color: 0x9fe9ff, transparent: true, opacity: 0.9 }));
    inner.visible = false; g.add(inner);
    const bubbles = sparkle(0xffffff, 10, 0.03); bubbles.position.set(-0.4, crest, 0); g.add(bubbles);
    const out = sparkle(0xbdf3ff, 18, 0.04); out.position.set(1.1, 0.2, 0); g.add(out);
    return {
      group: g, camera: { pos: [2.6, 3.2, 5.6], look: [0, 1.1, 0] },
      update(v, r, dt, t) {
        surf.userData.shader.uniforms.uTime.value = t;
        const running = v.fill === '水で満たした' && v.seal === '空気が入らない' && v.out < 3;
        inner.visible = running; out.visible = running; bubbles.visible = !running;
        if (running) animateSpark(out, dt, 0.3);
        if (!running) animateSpark(bubbles, dt, 0.15);
      },
      celebrate: () => burst(g, 1.1, 0.5, 0)
    };
  };

  AQUA_3D.sub = k => {
    const g = new THREE.Group();
    const sea = waterBox(9, 8, 9, 0.32); sea.position.y = 0.2; g.add(sea);
    const top = waterMesh(8.4, 8.4, 20); top.position.y = 3.1; g.add(top);
    const sub = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.1, 8, 20), M(0xf2c644, { metalness: 0.35, roughness: 0.4 }));
    hull.rotation.z = Math.PI / 2; sub.add(hull);
    const dome = sph(0.3, new THREE.MeshPhysicalMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.1 })); dome.position.set(0.1, 0.28, 0); sub.add(dome);
    const fin = box(0.5, 0.1, 0.6, M(0xcf4e3d)); fin.position.set(-0.9, 0.05, 0); sub.add(fin);
    const prop = new THREE.Group();
    for (let i = 0; i < 3; i++) { const b2 = box(0.05, 0.3, 0.1, steel); b2.rotation.x = i / 3 * 6.283; prop.add(b2); }
    prop.position.set(-1.15, 0, 0); sub.add(prop);
    const lamp = new THREE.SpotLight(0xfff6cf, 2.2, 9, 0.5, 0.6); lamp.position.set(0.8, 0.2, 0); lamp.target.position.set(4, -1, 0); sub.add(lamp, lamp.target);
    g.add(sub);
    const mkChest = y => { const t2 = new THREE.Group(); const b2 = box(0.66, 0.46, 0.56, M(0xa9702f)); t2.add(b2); const lid = box(0.7, 0.12, 0.6, gold); lid.position.y = 0.27; t2.add(lid); const band = box(0.1, 0.5, 0.6, gold); t2.add(band); t2.position.set(2.6, y, -0.2); return t2; };
    const chests = [mkChest(1.15), mkChest(-1.35)]; chests.forEach(c2 => g.add(c2));
    const floor = box(8, 0.2, 8, M(0x1b5f8a)); floor.position.y = -3.3; g.add(floor);
    const marks = new THREE.Group();
    [5, 10, 15, 20, 30, 40].forEach(d => {
      const y = 3.1 - d * 0.14;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 2), new THREE.MeshBasicMaterial({ color: 0xd6f6ff, transparent: true, opacity: 0.6 }));
      line.position.set(-3.9, y, 0); marks.add(line);
    });
    g.add(marks);
    // 気泡（M02-Q04, M05-Q08等でも共通の味付け）
    const bubbles = sparkle(0xd8f9ff, 20, 0.05); bubbles.visible = false; g.add(bubbles);
    return {
      group: g, camera: { pos: [3.6, 2.6, 6.2], look: [0.5, 0.1, 0] },
      update(v, r, dt, t) {
        top.userData.shader.uniforms.uTime.value = t;
        const depth = v.d !== undefined ? v.d : (v.box !== undefined ? (v.box === 0 || v.box === '5mの宝箱' ? 5 : 15) : 0);
        const shallow = v.box === undefined || v.box === 0 || v.box === '5mの宝箱';
        const y = shallow ? 1.35 : -1.15;
        chests[0].visible = v.box === undefined || shallow; chests[1].visible = v.box !== undefined && !shallow;
        sub.position.x = 0.2;
        sub.position.y += (y - sub.position.y) * Math.min(1, dt * 2.2);
        sub.rotation.z = Math.sin(t * 0.6) * 0.04;
        prop.rotation.x += dt * 6;
      },
      celebrate: () => burst(g, 2.4, -2.4, 0)
    };
  };

  AQUA_3D.bubble = k => {
    const g = new THREE.Group();
    const sea = waterBox(4.4, 6.4, 4.4, 0.28); sea.position.y = 1.0; g.add(sea);
    const top = waterMesh(4.4, 4.4, 16); top.position.y = 4.2; g.add(top);
    const floor = box(4.4, 0.2, 4.4, M(0x145a83)); floor.position.y = -2.2; g.add(floor);
    const bubbles = [];
    for (let i = 0; i < 5; i++) { const b = sph(0.14, new THREE.MeshPhysicalMaterial({ color: 0xd9f8ff, transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0 })); b.position.set(-1 + i * 0.5, -2 + i * 0.6, (i % 2 - 0.5) * 0.6); g.add(b); bubbles.push(b); }
    const probe = cyl(0.02, 0.02, 0.3, gold);
    return {
      group: g, camera: { pos: [3.4, 2.4, 6.2], look: [0, 0.8, 0] },
      update(v, r, dt, t) {
        top.userData.shader.uniforms.uTime.value = t;
        const d = v.d || 0, scale = Math.max(0.35, Math.pow(101.3 / (101.3 + 9.81 * d), 0.55));
        bubbles.forEach((b, i) => {
          b.position.y += dt * (0.4 + i * 0.05);
          if (b.position.y > 4.0) b.position.y = -2.1;
          b.scale.setScalar(scale * (0.8 + i * 0.06));
        });
      },
      celebrate: () => burst(g, 0, 2.5, 0)
    };
  };

  AQUA_3D.hatch = k => {
    const g = new THREE.Group();
    const sea = waterBox(6, 5, 5, 0.3); sea.position.y = 0.2; g.add(sea);
    const wall = box(0.5, 4.4, 4.4, M(0x547a8f)); wall.position.set(-1.6, 0.2, 0); g.add(wall);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 12, 36), steel); ring.rotation.y = Math.PI / 2; ring.position.set(-1.3, 0.2, 0); g.add(ring);
    const door = cyl(0.86, 0.86, 0.16, M(0x8fb6c8, { metalness: 0.5 })); door.rotation.z = Math.PI / 2; door.position.set(-1.28, 0.2, 0); g.add(door);
    const arrows = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const a = new THREE.Group();
      const shaft = cyl(0.03, 0.03, 0.5, M(0xe0553f)); shaft.rotation.z = Math.PI / 2; a.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 10), M(0xe0553f)); tip.rotation.z = Math.PI / 2; tip.position.x = -0.3; a.add(tip);
      a.position.set(-1.75 - i * 0.18, -0.6 + i * 0.35, 0);
      arrows.add(a);
    }
    g.add(arrows);
    return {
      group: g, camera: { pos: [3.4, 2.2, 5.6], look: [-0.6, 0.2, 0] },
      update(v, r, dt, t) {
        const area = (v.area === '2m²' || v.area === 1) ? 2 : 1;
        arrows.scale.setScalar(0.8 + area * 0.5);
        door.scale.setScalar(0.8 + area * 0.1);
      },
      celebrate: () => burst(g, -1.3, 0.2, 0)
    };
  };

  AQUA_3D.pod = k => {
    const g = new THREE.Group();
    const sea = waterBox(5, 5, 5, 0.3); sea.position.y = 0.4; g.add(sea);
    const top = waterMesh(5, 5, 14); top.position.y = 2.9; g.add(top);
    const pod = new THREE.Group();
    const body = sph(0.7, M(0xf3f8fb, { metalness: 0.2, roughness: 0.35 })); pod.add(body);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.06, 8, 28), M(0xe0553f)); band.rotation.x = Math.PI / 2; pod.add(band);
    const glass = sph(0.24, new THREE.MeshPhysicalMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.6 })); glass.position.set(0.42, 0.32, 0); pod.add(glass);
    g.add(pod);
    const ballast = new THREE.Group();
    for (let i = 0; i < 4; i++) { const b = box(0.18, 0.12, 0.18, M(0x5b6b76)); b.position.set(-0.3 + i * 0.2, -0.5 - i * 0.02, 0); ballast.add(b); }
    pod.add(ballast);
    const up = new THREE.Group(), down = new THREE.Group();
    const mkArrow = (dir) => { const a = new THREE.Group(); const sh = cyl(0.025, 0.025, 0.45, M(dir > 0 ? 0x38b7e6 : 0xe0553f)); a.add(sh); const tp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 10), M(dir > 0 ? 0x38b7e6 : 0xe0553f)); tp.position.y = dir * 0.3; a.add(tp); return a; };
    up.add(mkArrow(1)); down.add(mkArrow(-1));
    up.position.set(-0.9, 0.3, 0); down.position.set(-0.9, -0.3, 0); g.add(up, down);
    return {
      group: g, camera: { pos: [3.2, 2.2, 5.6], look: [0, 0.3, 0] },
      update(v, r, dt, t) {
        top.userData.shader.uniforms.uTime.value = t;
        const net = 1000 * 0.1 * AQUA_G - (40 + v.ballast) * AQUA_G;
        const targetY = 0.2 + Math.max(-1.4, Math.min(1.8, net / 400));
        pod.position.y += (targetY - pod.position.y) * Math.min(1, dt * 1.6);
        ballast.children.forEach((b, i) => b.visible = i < Math.ceil(v.ballast / 20));
        up.scale.setScalar(Math.max(0.3, Math.abs(net) / 300)); down.scale.setScalar(Math.max(0.3, Math.abs(net) / 300));
        up.visible = net > 0; down.visible = net <= 0;
      },
      celebrate: () => burst(g, 0, 1.4, 0)
    };
  };

  AQUA_3D.dam = k => {
    const g = new THREE.Group();
    const concrete = M(0xc9d4da, { roughness: 0.85 });
    const concreteDark = M(0x9fb0ba, { roughness: 0.9 });
    // 貯水池（左）
    const basin = box(4.2, 2.3, 3.0, glassMat); basin.position.set(-1.1, 1.15, 0); g.add(basin);
    const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4.2, 2.3, 3.0)), new THREE.LineBasicMaterial({ color: 0x6fc6e8 })); rim.position.copy(basin.position); g.add(rim);
    const w = waterBox(4.14, 1, 2.94, 0.62); w.position.set(-1.1, 0.6, 0); g.add(w);
    const surf = waterMesh(4.14, 2.94, 22); surf.position.set(-1.1, 1.2, 0); g.add(surf);
    // ダム本体（下広がりの2段）
    const lower = box(1.5, 1.6, 3.2, concrete); lower.position.set(1.7, 0.8, 0); g.add(lower);
    const upper = box(0.9, 1.0, 3.2, concreteDark); upper.position.set(1.75, 2.1, 0); g.add(upper);
    const crest = box(1.0, 0.12, 3.3, M(0xe8eef1)); crest.position.set(1.75, 2.64, 0); g.add(crest);
    // 水門と放流
    const gates = new THREE.Group();
    [-0.75, 0.75].forEach(z => { const gm = box(0.12, 0.55, 0.5, gold); gm.position.set(0.95, 0.55, z); gates.add(gm); });
    g.add(gates);
    const outflow = sparkle(0xbdf3ff, 30, 0.06); outflow.position.set(1.0, 0.4, 0); g.add(outflow);
    const tail = waterMesh(2.2, 2.6, 12); tail.position.set(2.0, 0.06, 0); g.add(tail);
    // 発電機（水車）
    const turbine = new THREE.Group(); turbine.add(gearMesh(0.3, 0.1, 10)); turbine.position.set(1.15, 1.35, 1.25); g.add(turbine);
    const house = box(0.5, 0.7, 0.5, M(0xf2c644)); house.position.set(1.15, 1.35, 1.25); g.add(house);
    // 流入管
    const inflow = tube([new THREE.Vector3(-3.6, 2.9, 0.7), new THREE.Vector3(-3.0, 2.75, 0.7), new THREE.Vector3(-2.6, 2.3, 0.7)], 0.1, steel); g.add(inflow);
    const inflowWater = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 8), new THREE.MeshBasicMaterial({ color: 0xa8ecff, transparent: true, opacity: 0.85 }));
    inflowWater.position.set(-2.62, 2.0, 0.7); g.add(inflowWater);
    // 水位計
    const gauge = box(0.1, 2.2, 0.1, new THREE.MeshBasicMaterial({ color: 0x2fb7e6, transparent: true, opacity: 0.6 })); gauge.position.set(-3.4, 1.1, -1.7); g.add(gauge);
    // 壁の圧力矢印（Q03用）
    const arrows = new THREE.Group();
    [0.3, 0.9, 1.5, 2.1].forEach((y, i) => {
      const a = new THREE.Group();
      const len = 0.18 + i * 0.16;
      const sh = box(len, 0.035, 0.035, M(0xe0553f)); sh.position.x = len / 2; a.add(sh);
      const tp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), M(0xe0553f)); tp.rotation.z = -Math.PI / 2; tp.position.x = len + 0.06; a.add(tp);
      a.position.set(0.94, y, -0.6); arrows.add(a);
    });
    g.add(arrows);
    return {
      group: g, camera: { pos: [3.2, 3.6, 7.2], look: [0.2, 1.15, 0] },
      update(v, r, dt, t) {
        surf.userData.shader.uniforms.uTime.value = t; tail.userData.shader.uniforms.uTime.value = t;
        let frac = 0.55;
        if (v.t !== undefined) frac = Math.min(0.96, Math.max(0.06, (60 + 4 * v.t) / 100));
        else if (v.p !== undefined && v.g !== undefined) frac = 0.55;
        else if (v.d !== undefined) frac = 0.92;
        w.scale.y = frac * 2.15; w.position.y = frac * 1.075;
        surf.position.y = frac * 2.15;
        turbine.rotation.z += dt * (1 + (v.p || 0) * 0.12);
        const flowing = (v.g === undefined) || v.g > 0;
        outflow.visible = flowing && (v.out === undefined || v.out > 0);
        if (outflow.visible) animateSpark(outflow, dt, 0.45);
        gates.children.forEach((gm, i) => gm.position.y = 0.55 + (v.g || 0) * 0.008 * (i + 1));
        arrows.visible = !!k.spec.id && k.spec.id === 'M04-Q03';
        if (arrows.visible) arrows.children.forEach((a, i) => a.visible = (i + 1) * 2 <= (v.d || 9));
      },
      celebrate: () => burst(g, 1.7, 2.7, 0)
    };
  };

  AQUA_3D.reservoir = k => {
    const g = new THREE.Group();
    const mk = (x, w, depth) => {
      const c = box(w, 2.0, 2.8, glassMat); c.position.set(x, 1.0, 0); g.add(c);
      const wb = waterBox(w - 0.06, 1, 2.74, 0.65); wb.position.set(x, 0.5, 0); g.add(wb);
      const s = waterMesh(w - 0.06, 2.74, 14); s.position.set(x, 1.0, 0); g.add(s);
      return { wb, s, x };
    };
    const a = mk(-1.7, 2.2, 1), b = mk(1.5, 1.1, 1);
    const lblA = box(0.5, 0.06, 0.02, gold), lblB = box(0.5, 0.06, 0.02, gold);
    lblA.position.set(-1.7, 2.1, 0); lblB.position.set(1.5, 2.1, 0); g.add(lblA, lblB);
    return {
      group: g, camera: { pos: [3.4, 2.8, 6.0], look: [0, 1.0, 0] },
      update(v, r, dt, t) {
        a.s.userData.shader.uniforms.uTime.value = t; b.s.userData.shader.uniforms.uTime.value = t;
        const hA = Math.min(1.9, v.vol / 20), hB = Math.min(1.9, v.vol / 10);
        a.wb.scale.y = Math.max(0.03, hA); a.wb.position.y = Math.max(0.03, hA) / 2; a.s.position.y = Math.max(0.03, hA);
        b.wb.scale.y = Math.max(0.03, hB); b.wb.position.y = Math.max(0.03, hB) / 2; b.s.position.y = Math.max(0.03, hB);
      },
      celebrate: () => burst(g, 0, 2.0, 0)
    };
  };

  AQUA_3D.bottle = k => {
    const g = new THREE.Group();
    const prof = [];
    for (let i = 0; i <= 12; i++) { const y = i / 12 * 2.2; const r = y > 1.7 ? 0.28 - (y - 1.7) * 0.25 : 0.55; prof.push(new THREE.Vector2(Math.max(0.12, r), y)); }
    const bottle = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), new THREE.MeshPhysicalMaterial({ color: 0xdff5ff, transparent: true, opacity: 0.28, roughness: 0.06, side: THREE.DoubleSide, depthWrite: false }));
    bottle.position.y = 0.1; g.add(bottle);
    const w = waterBox(0.86, 1, 0.86, 0.7); w.position.set(0, 0.6, 0); g.add(w);
    const surf = waterMesh(0.84, 0.84, 12); surf.position.y = 1.1; g.add(surf);
    const cap = cyl(0.27, 0.27, 0.16, gold); cap.position.y = 2.42; g.add(cap);
    const hole = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 8, 16), steel); hole.position.set(0.53, 0.35, 0); hole.rotation.y = Math.PI / 2; g.add(hole);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 1, 8), new THREE.MeshBasicMaterial({ color: 0x9fe9ff, transparent: true, opacity: 0.85 }));
    jet.rotation.z = Math.PI / 2.6; jet.position.set(0.85, 0.2, 0); g.add(jet);
    const drops = sparkle(0xc8f5ff, 14, 0.03); drops.position.set(1.1, 0.1, 0); g.add(drops);
    return {
      group: g, camera: { pos: [2.2, 2.4, 4.6], look: [0, 1.1, 0] },
      update(v, r, dt, t) {
        surf.userData.shader.uniforms.uTime.value = t;
        const open = v.vent === '空気穴をあける' || v.vent === 1;
        const flow = open ? 0.8 : Math.max(0, 0.8 - 0.09 * (v.t || 0));
        jet.visible = flow > 0.03; jet.scale.y = 0.4 + flow; drops.visible = jet.visible;
        if (jet.visible) animateSpark(drops, dt, 0.3);
      },
      celebrate: () => burst(g, 0.8, 0.6, 0)
    };
  };

  AQUA_3D.cup = k => {
    const g = new THREE.Group();
    const tank = box(3, 2.6, 2.6, glassMat); tank.position.y = 1.3; g.add(tank);
    const w = waterBox(2.94, 1, 2.54, 0.62); w.position.y = 1.3; g.add(w);
    const surf = waterMesh(2.94, 2.54, 16); surf.position.y = 2.6; g.add(surf);
    const cup = new THREE.Group();
    const body = cyl(0.55, 0.5, 0.95, new THREE.MeshPhysicalMaterial({ color: 0xe9fbff, transparent: true, opacity: 0.4, roughness: 0.08, side: THREE.DoubleSide }), 24);
    body.position.y = 0.48; cup.add(body);
    const air = cyl(0.49, 0.49, 0.9, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); air.position.y = 0.5; cup.add(air);
    const bottom = cyl(0.55, 0.55, 0.06, M(0xd6eff9)); bottom.position.y = 0; cup.add(bottom);
    cup.position.set(0, 1.2, 0); g.add(cup);
    return {
      group: g, camera: { pos: [3.0, 2.4, 5.2], look: [0, 1.3, 0] },
      update(v, r, dt, t) {
        surf.userData.shader.uniforms.uTime.value = t;
        const d = v.d || 0, vol = Math.max(0.05, 101.3 / (101.3 + 9.81 * d));
        const y = 2.35 - Math.min(2.1, d * 0.6);
        cup.position.y += (y - cup.position.y) * Math.min(1, dt * 2);
        air.scale.y = vol; air.position.y = 0.95 - (1 - vol) * 0.45;
        air.material.opacity = 0.16 + 0.3 * vol;
      },
      celebrate: () => burst(g, 0, 2.0, 0)
    };
  };

  AQUA_3D.boat = k => {
    const g = new THREE.Group();
    const basin = box(4.4, 1.6, 3.2, glassMat); basin.position.y = 0.8; g.add(basin);
    const w = waterBox(4.34, 1, 3.14, 0.6); w.position.y = 0.78; g.add(w);
    const surf = waterMesh(4.34, 3.14, 16); surf.position.y = 1.5; g.add(surf);
    const floor = box(4.4, 0.08, 3.2, M(0x2a7fa6)); floor.position.y = 0.05; g.add(floor);
    const clay = M(0x9b6b45, { roughness: 0.85 });
    // 丸い塊（沈む）
    const ball = sph(0.32, clay); ball.position.set(-1.1, 0.3, 0); g.add(ball);
    // 船形（浮く）: 底板＋4枚の側板で中空の船を作る
    const boat = new THREE.Group();
    const bottom = box(1.3, 0.08, 0.72, clay); bottom.position.y = 0.06; boat.add(bottom);
    const sideL = box(1.3, 0.34, 0.07, clay); sideL.position.set(0, 0.23, 0.36); boat.add(sideL);
    const sideR = box(1.3, 0.34, 0.07, clay); sideR.position.set(0, 0.23, -0.36); boat.add(sideR);
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.34, 10, 1, false, Math.PI, Math.PI), clay); bow.rotation.x = Math.PI / 2; bow.position.set(0.64, 0.23, 0); boat.add(bow);
    const stern = box(0.07, 0.34, 0.72, clay); stern.position.set(-0.64, 0.23, 0); boat.add(stern);
    boat.position.set(1.0, 1.36, 0); g.add(boat);
    return {
      group: g, camera: { pos: [3.0, 2.5, 5.4], look: [0, 1.1, 0] },
      update(v, r, dt, t) {
        surf.userData.shader.uniforms.uTime.value = t;
        const isBoat = v.shape === '中空の船形' || v.shape === 1;
        boat.visible = isBoat; ball.visible = !isBoat;
        boat.position.y = 1.40 + Math.sin(t * 1.4) * 0.025;
        boat.rotation.z = Math.sin(t * 1.1) * 0.02;
      },
      celebrate: () => burst(g, 1.0, 1.7, 0)
    };
  };

  AQUA_3D.balloon = k => {
    const g = new THREE.Group();
    const sea = waterBox(4, 5.6, 4, 0.3); sea.position.y = 0.8; g.add(sea);
    const top = waterMesh(4, 4, 14); top.position.y = 3.4; g.add(top);
    const string = cyl(0.012, 0.012, 1.2, M(0xe9f6ff)); string.position.y = -0.6; g.add(string);
    const balloon = sph(0.34, new THREE.MeshPhysicalMaterial({ color: 0xff8fb0, transparent: true, opacity: 0.85, roughness: 0.25 })); g.add(balloon);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 10), M(0xe06a90)); knot.position.y = -0.36; knot.rotation.x = Math.PI; g.add(knot);
    return {
      group: g, camera: { pos: [2.8, 2.2, 5.2], look: [0, 0.6, 0] },
      update(v, r, dt, t) {
        top.userData.shader.uniforms.uTime.value = t;
        const d = v.d || 0, vol = 101.3 / (101.3 + 9.81 * d);
        balloon.scale.setScalar(Math.max(0.45, Math.pow(vol, 0.5)));
        balloon.position.y = 2.6 - Math.min(2.6, d * 0.16);
        string.position.y = balloon.position.y - 0.6 - 0.05;
        balloon.rotation.z = Math.sin(t * 1.2) * 0.05;
      },
      celebrate: () => burst(g, 0, 2.2, 0)
    };
  };

  AQUA_3D.fish = k => {
    const g = new THREE.Group();
    const sea = waterBox(3.6, 3.4, 3.6, 0.28); g.add(sea);
    const top = waterMesh(3.6, 3.6, 12); top.position.y = 1.7; g.add(top);
    const fish = new THREE.Group();
    const body = sph(0.5, M(0x4fc3d9, { roughness: 0.35 })); body.scale.set(1.5, 0.85, 0.7); fish.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 4), M(0x2f9fb8)); tail.rotation.z = Math.PI / 2; tail.position.x = -0.9; fish.add(tail);
    const eye = sph(0.07, M(0x123c4f)); eye.position.set(0.55, 0.12, 0.22); fish.add(eye);
    const bladder = sph(0.16, new THREE.MeshPhysicalMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.6 })); bladder.position.set(-0.05, 0.05, 0); fish.add(bladder);
    fish.position.y = 0.2; g.add(fish);
    const up = new THREE.Group(), down = new THREE.Group();
    const mkA = c => { const a = new THREE.Group(); const s2 = cyl(0.02, 0.02, 0.4, M(c)); a.add(s2); const tp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 8), M(c)); tp.position.y = 0.27; a.add(tp); return a; };
    up.add(mkA(0x38b7e6)); down.add(mkA(0xe0553f));
    up.position.set(1.0, 0.35, 0); down.position.set(1.0, -0.1, 0); g.add(up, down);
    return {
      group: g, camera: { pos: [2.6, 1.8, 4.8], look: [0, 0.1, 0] },
      update(v, r, dt, t) {
        top.userData.shader.uniforms.uTime.value = t;
        bladder.scale.setScalar(0.5 + v.v * 1.6);
        const net = (2.8 + v.v) * AQUA_G - 3 * AQUA_G;
        fish.position.y = 0.2 + Math.max(-0.9, Math.min(0.9, net / 12));
        fish.position.x = Math.sin(t * 0.8) * 0.25;
        up.scale.setScalar(Math.max(0.5, Math.abs(net) / 3)); down.scale.setScalar(Math.max(0.5, Math.abs(net) / 3));
        up.visible = net > 0.2; down.visible = net <= 0.2;
      },
      celebrate: () => burst(g, 0, 0.3, 0)
    };
  };

  AQUA_3D.turtle = k => {
    const g = new THREE.Group();
    const sea = waterBox(4.6, 5, 4.6, 0.3); sea.position.y = 0.4; g.add(sea);
    const top = waterMesh(4.6, 4.6, 16); top.position.y = 2.9; g.add(top);
    const turtle = new THREE.Group();
    const shell = sph(0.5, M(0x4f8f56)); shell.scale.set(1.2, 0.5, 0.9); turtle.add(shell);
    const head = sph(0.17, M(0x6faa63)); head.position.set(0.62, 0.05, 0); turtle.add(head);
    [[0.3, 0.5], [0.3, -0.5], [-0.4, 0.45], [-0.4, -0.45]].forEach(([x, z]) => { const f = box(0.34, 0.06, 0.2, M(0x7fb872)); f.position.set(x, 0.02, z); turtle.add(f); });
    g.add(turtle);
    const surfaceRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.02, 6, 40), new THREE.MeshBasicMaterial({ color: 0xe8ffff, transparent: true, opacity: 0.7 }));
    surfaceRing.rotation.x = Math.PI / 2; surfaceRing.position.y = 2.93; g.add(surfaceRing);
    return {
      group: g, camera: { pos: [3.4, 2.2, 5.6], look: [0, 0.8, 0] },
      update(v, r, dt, t) {
        top.userData.shader.uniforms.uTime.value = t;
        const d = [0, 10, 30][v.d || 0], targetY = d === 0 ? 2.55 : 2.55 - Math.min(3.4, d * 0.12);
        turtle.position.y += (targetY - turtle.position.y) * Math.min(1, dt * 1.4);
        turtle.rotation.z = Math.sin(t * 1.2) * 0.06;
        turtle.position.x = Math.sin(t * 0.5) * 0.4;
      },
      celebrate: () => burst(g, 0, 2.7, 0)
    };
  };

  AQUA_3D.creature = k => {
    const g = new THREE.Group();
    const sea = waterBox(4.4, 6.2, 4.4, 0.34); sea.position.y = 0.6; g.add(sea);
    const top = waterMesh(4.4, 4.4, 14); top.position.y = 3.6; g.add(top);
    const jelly = new THREE.Group();
    const bell = sph(0.55, new THREE.MeshPhysicalMaterial({ color: 0xffb4d0, transparent: true, opacity: 0.55, roughness: 0.2 })); bell.scale.y = 0.7; jelly.add(bell);
    for (let i = 0; i < 6; i++) { const tnt = cyl(0.02, 0.005, 0.6, new THREE.MeshBasicMaterial({ color: 0xffcfe0, transparent: true, opacity: 0.7 })); tnt.position.set((i % 3 - 1) * 0.25, -0.45, Math.floor(i / 3) * 0.2 - 0.1); jelly.add(tnt); }
    g.add(jelly);
    const pocket = sph(0.22, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })); pocket.position.set(0, 0.05, 0); jelly.add(pocket);
    const light = new THREE.PointLight(0xbfefff, 1.2, 9); light.position.set(0, 3.2, 2); g.add(light);
    return {
      group: g, camera: { pos: [3.0, 2.0, 5.4], look: [0, 0.4, 0] },
      update(v, r, dt, t) {
        top.userData.shader.uniforms.uTime.value = t;
        const d = v.d || 0, vol = Math.max(0.03, 101.3 / (101.3 + 9.81 * d));
        pocket.scale.setScalar(0.4 + vol * 0.9);
        jelly.position.y = 2.8 - Math.min(5.2, d * 0.018);
        light.intensity = Math.max(0.08, 1.4 - d / 220);
        jelly.position.y += Math.sin(t * 0.8) * 0.002;
      },
      celebrate: () => burst(g, 0, 2.4, 0)
    };
  };

  AQUA_3D.fountain = k => {
    const g = new THREE.Group(), id = k.spec.id;
    const basin = cyl(1.75, 1.9, 0.34, M(0xcfe6ef)); basin.position.y = 0.17; g.add(basin);
    const inner = cyl(1.55, 1.7, 0.26, M(0x1c6f93, { metalness: 0.2, roughness: 0.35 })); inner.position.y = 0.19; g.add(inner);
    const surf = waterDisc(1.56, 56); surf.position.y = 0.375; g.add(surf);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.06, 10, 64), steel); rim.rotation.x = Math.PI / 2; rim.position.y = 0.34; g.add(rim);
    const nozzle = cyl(0.08, 0.14, 0.42, gold); nozzle.position.y = 0.4; g.add(nozzle);
    const jets = [];
    const dropGroups = [];
    const curves = [null, null];
    const mkJet = () => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xbdf3ff, transparent: true, opacity: 0.78 });
      const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); g.add(m); jets.push(m); return m;
    };
    const nJets = (id === 'M03-Q03' || id === 'M03-Q10') ? 2 : 1;
    for (let i = 0; i < nJets; i++) mkJet();
    const dropGeo = new THREE.SphereGeometry(0.055, 7, 6);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xe4fbff, transparent: true, opacity: 0.95 });
    const droplets = [];
    for (let i = 0; i < 64; i++) { const d = new THREE.Mesh(dropGeo, dropMat); d.visible = false; g.add(d); droplets.push({ m: d, t: Math.random() }); }

    function jetCurve(angleDeg, height, side) {
      const pts = [], a = angleDeg * Math.PI / 180;
      if (height > 0) {
        const top = 0.45 + height * 0.92;
        for (let i = 0; i <= 18; i++) { const u = i / 18; pts.push(new THREE.Vector3(0, 0.45 + (top - 0.45) * u, 0)); }
        return new THREE.CatmullRomCurve3(pts);
      }
      // 見た目用に、飛距離∝sin2θ・最高点∝sin²θ の放物線を描く（物理の関係は保つ）
      const range = 3.1 * Math.sin(2 * a), apex = 1.5 * Math.pow(Math.sin(a), 2);
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        pts.push(new THREE.Vector3(side * range * u, 0.42 + 4 * apex * u * (1 - u), 0));
      }
      return new THREE.CatmullRomCurve3(pts);
    }
    let lastKey = '';
    function rebuild(v) {
      let key = '';
      const cfg = [];
      if (id === 'M03-Q02') cfg.push({ ang: v.angle === undefined ? 45 : v.angle, side: 1 });
      else if (id === 'M03-Q03') { cfg.push({ ang: v.l === undefined ? 30 : v.l, side: 1 }); cfg.push({ ang: v.r === undefined ? 60 : v.r, side: -1 }); }
      else if (id === 'M03-Q10') { cfg.push({ ang: 55, side: 1, q: v.l }); cfg.push({ ang: 55, side: -1, q: v.r }); }
      else if (id === 'M03-Q04' || id === 'M03-Q05') cfg.push({ ang: v.angle === undefined ? 45 : [30, 60, 90][v.angle] || v.angle, side: 1 });
      else cfg.push({ ang: 0, side: 1, h: id === 'M03-Q09' ? (v.out === 0 || v.out === '1m' ? 1.6 : 2.4) : (v.h === undefined ? 2 : Math.min(4.2, v.h * 1.15)) });
      key = JSON.stringify(cfg);

      if (key === lastKey) return;
      lastKey = key;
      cfg.forEach((c, i) => {
        const curve = jetCurve(c.ang, c.h || 0, c.side);
        curves[i] = curve;
        const geo = new THREE.TubeGeometry(curve, 44, 0.058, 10, false);
        jets[i].geometry.dispose(); jets[i].geometry = geo;
        jets[i].visible = true;
        jets[i].material.opacity = id === 'M03-Q07' ? 0.6 : 0.82;
        jets[i].scale.setScalar(id === 'M03-Q07' ? ((v.area === 1) ? 0.7 : (v.area === 2 ? 0.45 : 1)) : 1);
      });
      for (let i = cfg.length; i < jets.length; i++) jets[i].visible = false;
    }
    return {
      group: g, camera: { pos: [0, 2.1, 6.6], look: [0, 1.15, 0] },
      update(v, r, dt, t) {
        surf.userData.shader.uniforms.uTime.value = t;
        rebuild(v);
        const active = curves.filter(Boolean);
        droplets.forEach((d2, i) => {
          const cur = active[i % Math.max(1, active.length)];
          if (!cur) { d2.m.visible = false; return; }
          d2.t += dt * 0.42;
          if (d2.t > 1) d2.t -= 1;
          const p = cur.getPoint(d2.t);
          d2.m.position.copy(p);
          d2.m.visible = p.y > 0.36;
          d2.m.scale.setScalar(0.7 + (i % 3) * 0.25);
        });
      },
      celebrate: () => burst(g, 0, 2.4, 0)
    };
  };

  AQUA_3D.pump = AQUA_3D.dam;
  AQUA_3D.tanks = AQUA_3D.wheel;

  function animateSpark(pts, dt, scale) {
    pts.userData.t += dt;
    const pos = pts.geometry.attributes.position, d = pts.userData.dir;
    for (let i = 0; i < d.length; i++) {
      const tt = (pts.userData.t * 0.8 + i * 0.07) % 1;
      pos.setXYZ(i, d[i].x * tt * (scale || 0.4), d[i].y * tt * (scale || 0.4), d[i].z * tt * 0.3);
    }
    pos.needsUpdate = true;
    pts.material.opacity = 0.85 * (1 - (pts.userData.t % 1) * 0.4);
  }

  let burstObj = null;
  function burst(group, x, y, z) {
    if (burstObj && burstObj.parent) burstObj.parent.remove(burstObj);
    burstObj = sparkle(0xffe9a8, 40, 0.09);
    burstObj.position.set(x, y, z);
    burstObj.userData.burst = 1;
    group.add(burstObj);
    return burstObj;
  }

  /* ---------------- mount ---------------- */
  function mount(canvas, key, opts) {
    const builder = AQUA_3D[key];
    if (!builder) return null;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.AQ_LOWQ ? 1 : 2));
    const scene = new THREE.Scene();
    const under = ['sub', 'bubble', 'hatch', 'pod', 'cup', 'boat', 'fish', 'turtle', 'creature', 'balloon'].indexOf(key) >= 0;
    scene.add(backdrop(scene, under ? 0x1a6f96 : 0xf2fdff, under ? 0x072a40 : 0xbfe6f7));
    scene.fog = new THREE.Fog(under ? 0x07334c : 0xdff4fb, under ? 9 : 13, under ? 24 : 30);
    const camera = new THREE.PerspectiveCamera(42, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 100);
    const hemi = new THREE.HemisphereLight(0xe7fbff, under ? 0x0a3550 : 0x2a6f8a, under ? 1.9 : 1.5); scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 2.1); dir.position.set(5, 9, 6); scene.add(dir);
    const fill = new THREE.DirectionalLight(0x9fe6ff, under ? 1.1 : 0.75); fill.position.set(-6, 3, -4); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xbdf3ff, 0.9); rim.position.set(0, 2, -8); scene.add(rim);
    const spec = opts.spec || {};
    const kit = { stage: Object.assign({ outlet: 0.5, crest: 2.05 }, opts.stage || {}), spec };
    const inst = builder(kit);
    scene.add(inst.group);
    const cam = inst.camera || { pos: [3, 2.5, 5], look: [0, 1, 0] };
    let camPos = new THREE.Vector3(cam.pos[0], cam.pos[1], cam.pos[2]);
    const look = new THREE.Vector3(cam.look[0], cam.look[1], cam.look[2]);
    camera.position.copy(camPos); camera.lookAt(look);
    let yaw = 0, pitch = 0, drag = false, lx = 0, ly = 0, idle = 0;
    const down = e => { drag = true; lx = e.clientX; ly = e.clientY; idle = 0; };
    const move = e => {
      if (!drag) return;
      yaw += (e.clientX - lx) * 0.008; pitch = Math.max(-0.5, Math.min(0.6, pitch + (e.clientY - ly) * 0.005));
      lx = e.clientX; ly = e.clientY;
    };
    const up = () => { drag = false; };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    let raf = 0, last = performance.now(), t = 0, frames = 0, fpsT = 0, fps = 0, low = 0;
    const resize = () => {
      const w = canvas.clientWidth || 300, h = canvas.clientHeight || 220;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(es => { es.forEach(e => visible = e.isIntersecting); }, { threshold: 0.02 }) : null;
    if (io) io.observe(canvas);
    const loop = now => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (document.hidden || !visible) return;
      t += dt;
      try { inst.update(window.__AQ_V || {}, null, dt, t); } catch (e) { }
      if (burstObj) {
        const b = burstObj; b.userData.t += dt;
        const pos = b.geometry.attributes.position;
        for (let i = 0; i < b.userData.dir.length; i++) { const tt = b.userData.t * 1.1; pos.setXYZ(i, b.userData.dir[i].x * tt, b.userData.dir[i].y * tt, b.userData.dir[i].z * tt); }
        pos.needsUpdate = true;
        b.material.opacity = Math.max(0, 1 - b.userData.t * 0.6);
        if (b.userData.t > 2.2) { b.parent && b.parent.remove(b); burstObj = null; }
      }
      if (!drag) { idle += dt; camPos = new THREE.Vector3(cam.pos[0], cam.pos[1], cam.pos[2]); }
      camera.position.set(
        cam.pos[0] * Math.cos(yaw) - cam.pos[2] * Math.sin(yaw),
        cam.pos[1] * Math.cos(pitch) + Math.sin(pitch) * 2,
        cam.pos[0] * Math.sin(yaw) + cam.pos[2] * Math.cos(yaw)
      );
      camera.lookAt(look);
      renderer.render(scene, camera);
      frames++; fpsT += dt;
      if (fpsT >= 1) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; window.__AQ_FPS = fps; }
    };
    raf = requestAnimationFrame(loop);
    window.__AQ_LAST = { scene, inst, camera };
    return {
      update(v) { window.__AQ_V = v; },
      celebrate() { if (inst.celebrate) inst.celebrate(); },
      resize,
      dispose() {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        if (io) io.disconnect();
        scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (Array.isArray(o.material)) o.material.forEach(m => m.dispose()); else o.material.dispose(); } });
        renderer.dispose();
      },
      get fps() { return fps; }
    };
  }

  window.AQUA_3D = { mount, has: key => !!AQUA_3D[key] };
})();
