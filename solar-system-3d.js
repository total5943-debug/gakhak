/* Separate scene implementation. Dynamic remote modules also work from a local HTML file. */
(async () => {
  const loading = document.getElementById('space-load');
  const loadMessage = loading.querySelector('p');
  const slowLoad = setTimeout(() => { loadMessage.textContent = '불러오기가 지연되고 있습니다. 인터넷 연결을 확인해 주세요.'; }, 15000);
  try {
    const THREE = await import('three');
    const {OrbitControls} = await import('three/addons/controls/OrbitControls.js');
    const stage = document.getElementById('space-stage');
    const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.domElement.setAttribute('aria-label', '회전하고 확대할 수 있는 3D 태양계. 아래 천체 버튼으로도 선택할 수 있습니다.');
    document.getElementById('space-canvas').append(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#02040b');
    const camera = new THREE.PerspectiveCamera(48, 1, .1, 2200);
    camera.position.set(0, 100, 150);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = .06;
    controls.minDistance = 4;
    controls.maxDistance = 350;
    controls.enablePan = false;
    scene.add(new THREE.AmbientLight(0x7694c0, .65));
    const sunlight = new THREE.PointLight(0xffe2b3, 1900, 0, 1.25);
    scene.add(sunlight);
    let seed = 413;
    function random() { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; }
    function glowTexture() {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
      const ctx = canvas.getContext('2d');
      const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
      gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.15,'rgba(255,255,255,.55)');gradient.addColorStop(.5,'rgba(255,255,255,.12)');gradient.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;ctx.fillRect(0,0,128,128);
      return new THREE.CanvasTexture(canvas);
    }
    const glowMap = glowTexture();
    const starPositions = [], starColors = [];
    for (let i=0;i<6500;i++) {
      const radius=450+random()*500, theta=random()*Math.PI*2, z=random()*2-1, radial=Math.sqrt(1-z*z);
      starPositions.push(radius*radial*Math.cos(theta),radius*z,radius*radial*Math.sin(theta));
      const c = new THREE.Color().setHSL(.55+random()*.15,.15+random()*.35,.6+random()*.4);
      starColors.push(c.r,c.g,c.b);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));
    starGeometry.setAttribute('color',new THREE.Float32BufferAttribute(starColors,3));
    scene.add(new THREE.Points(starGeometry,new THREE.PointsMaterial({size:2.0,map:glowMap,transparent:true,vertexColors:true,depthWrite:false,blending:THREE.AdditiveBlending})));
    // Distant faint clouds give depth without external photographic assets.
    for(let i=0;i<20;i++) {
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:i%2?0x284b93:0x5a2f74,transparent:true,opacity:.12,depthWrite:false,blending:THREE.AdditiveBlending}));
      const angle=i/20*Math.PI*2;
      sprite.position.set(Math.cos(angle)*500,Math.sin(angle*2)*130-120,Math.sin(angle)*500);
      sprite.scale.set(260+random()*160,180+random()*160,1);scene.add(sprite);
    }
    const sunMaterial = new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:'varying vec3 vPosition; varying vec3 vNormal; void main(){vPosition=position;vNormal=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float time;varying vec3 vPosition;varying vec3 vNormal;void main(){float n=sin(vPosition.x*9.+time)*sin(vPosition.y*12.-time*.7)*sin(vPosition.z*10.+time*.3);float f=sin(vPosition.x*23.+vPosition.y*18.+time)*.12;vec3 c=mix(vec3(1.,.26,.025),vec3(1.,.86,.28),.55+n*.25+f);gl_FragColor=vec4(c*1.7,1.);}' });
    const sun=new THREE.Mesh(new THREE.SphereGeometry(5.6,64,48),sunMaterial);scene.add(sun);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:0xff8c25,transparent:true,opacity:.65,depthWrite:false,blending:THREE.AdditiveBlending}));
    halo.scale.set(34,34,1);scene.add(halo);
    function surface(kind, color) {
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
      const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,512,256);
      if(kind==='gas') {
        for(let y=0;y<256;y++) {ctx.fillStyle=`rgba(${y%19<9?'255,232,191':'68,43,31'},${.05+Math.sin(y*.32)*.05+random()*.11})`;ctx.fillRect(0,y,512,1);}
        ctx.fillStyle='#a65e3d';ctx.beginPath();ctx.ellipse(350,155,30,11,-.15,0,Math.PI*2);ctx.fill();
      } else if(kind==='earth') {
        for(let i=0;i<65;i++) {const x=random()*512,y=35+random()*180;ctx.fillStyle=i%3?'#497958':'#a59864';ctx.beginPath();for(let j=0;j<12;j++){const a=j/12*Math.PI*2,r=8+random()*18;const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.6;j?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();}
        ctx.fillStyle='#dce8ef';ctx.fillRect(0,0,512,9);ctx.fillRect(0,247,512,9);
        for(let i=0;i<90;i++){ctx.fillStyle='#ffffff35';ctx.beginPath();ctx.ellipse(random()*512,random()*256,10+random()*35,1+random()*4,-.2,0,Math.PI*2);ctx.fill();}
      } else {
        for(let i=0;i<1600;i++){ctx.fillStyle=i%2?'#ffffff12':'#00000016';ctx.beginPath();ctx.ellipse(random()*512,random()*256,1+random()*6,1+random()*4,0,0,Math.PI*2);ctx.fill();}
      }
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=renderer.capabilities.getMaxAnisotropy();return texture;
    }
    const definitions=[
      ['수성','MERCURY',.65,12,.95,'#a8a09a','rock','태양과 가장 가까운 작은 암석형 행성. 대기가 매우 희박하고 낮과 밤의 온도 차가 큽니다.'],
      ['금성','VENUS',1.05,17,.7,'#d8b374','rock','두꺼운 대기와 강한 온실효과를 가진 지구형 행성입니다. 황금빛 구름 아래에 뜨거운 표면이 있습니다.'],
      ['지구','EARTH',1.12,23,.5,'#2469a4','earth','액체 물의 바다와 생명이 있는 우리의 행성입니다. 푸른 바다, 대륙과 구름을 표현했습니다.'],
      ['화성','MARS',.83,29,.38,'#bd6845','rock','산화철 때문에 붉게 보이는 암석형 행성. 얇은 대기와 다양한 지형을 가지고 있습니다.'],
      ['목성','JUPITER',3.5,42,.21,'#caa17d','gas','태양계에서 가장 큰 행성. 띠 모양 구름과 거대한 폭풍이 있는 가스형 거대 행성입니다.'],
      ['토성','SATURN',2.9,56,.15,'#d4bd8e','gas','얼음과 암석 입자로 이루어진 뚜렷한 고리를 가진 가스형 거대 행성입니다.'],
      ['천왕성','URANUS',1.95,70,.10,'#8bcbd4','rock','청록빛을 띠는 얼음형 거대 행성. 자전축이 크게 기울어져 있습니다.'],
      ['해왕성','NEPTUNE',1.9,84,.075,'#355cc1','rock','여덟 행성 중 가장 바깥쪽의 얼음형 거대 행성으로 강한 바람과 폭풍이 관측됩니다.']
    ];
    const orbitGroup=new THREE.Group();scene.add(orbitGroup);
    const bodies=[{name:'태양',english:'SUN',mesh:sun,radius:5.6,color:'#ffb546',description:'태양계의 중심에 있는 별입니다. 중심부의 핵융합으로 에너지를 만들어 빛과 열을 내보냅니다.'}];
    definitions.forEach((d,index)=>{
      const [name,english,radius,distance,speed,color,kind,description]=d;
      const mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,48,32),new THREE.MeshStandardMaterial({map:surface(kind,color),roughness:1,metalness:0}));
      const body={name,english,radius,distance,speed,color,description,mesh,angle:index*.78+.3};scene.add(mesh);bodies.push(body);
      const points=[];for(let j=0;j<180;j++){const a=j/180*Math.PI*2;points.push(new THREE.Vector3(Math.cos(a)*distance,0,Math.sin(a)*distance));}
      orbitGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x577291,transparent:true,opacity:.22})));
      if(name==='토성') {
        const ring=new THREE.Mesh(new THREE.RingGeometry(radius*1.45,radius*2.35,120),new THREE.MeshStandardMaterial({color:0xb6a380,side:THREE.DoubleSide,transparent:true,opacity:.75,roughness:1}));
        ring.rotation.x=Math.PI*.42;mesh.add(ring);
        const gap=new THREE.Mesh(new THREE.RingGeometry(radius*1.95,radius*2.02,120),new THREE.MeshBasicMaterial({color:0x15151c,side:THREE.DoubleSide}));gap.rotation.copy(ring.rotation);mesh.add(gap);
      }
      if(name==='地球'||name==='지구') {
        const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(radius*1.045,32,24),new THREE.MeshBasicMaterial({color:0x62aaff,transparent:true,opacity:.07,side:THREE.BackSide}));mesh.add(atmosphere);
      }
      if(name==='천왕성') mesh.rotation.z=Math.PI*.54;
    });
    const asteroidPositions=[];
    for(let i=0;i<1600;i++){const a=random()*Math.PI*2,r=33+random()*4;asteroidPositions.push(Math.cos(a)*r,(random()-.5)*1.1,Math.sin(a)*r);}
    const asteroidGeometry=new THREE.BufferGeometry();asteroidGeometry.setAttribute('position',new THREE.Float32BufferAttribute(asteroidPositions,3));
    const belt=new THREE.Points(asteroidGeometry,new THREE.PointsMaterial({color:0x8f8072,size:.12,transparent:true,opacity:.65}));scene.add(belt);
    const labels=document.getElementById('planet-labels');
    const picker=document.getElementById('planet-picker');
    let selected=null, flight=null, paused=matchMedia('(prefers-reduced-motion: reduce)').matches, speed=1;
    const pauseButton=document.getElementById('toggle-motion');
    function updatePause(){pauseButton.textContent=paused?'공전 재생':'공전 일시정지';pauseButton.setAttribute('aria-pressed',String(paused));}updatePause();
    function goTo(body) {
      selected=body;
      const offset=new THREE.Vector3(body.radius*3,body.radius*2.2,body.radius*5.5);
      flight={offset,progress:0};
      controls.minDistance=body.radius*1.6;
      document.getElementById('focus-name').textContent=body.name;
      document.getElementById('focus-type').textContent=body.english;
      document.getElementById('focus-description').textContent=body.description;
      bodies.forEach(item=>item.button.setAttribute('aria-pressed',String(item===body)));
    }
    bodies.forEach(body=>{
      const button=document.createElement('button');button.type='button';button.setAttribute('aria-pressed','false');
      const dot=document.createElement('span');dot.className='planet-dot';dot.style.setProperty('--planet-color',body.color);dot.setAttribute('aria-hidden','true');
      button.append(dot,document.createTextNode(body.name));button.addEventListener('click',()=>goTo(body));picker.append(button);body.button=button;
      const label=document.createElement('span');label.className='planet-label';label.textContent=body.name;labels.append(label);body.label=label;
    });
    function resetView(top=false) {
      selected=null;flight=null;controls.minDistance=4;
      camera.position.set(0,top?180:100,top?.1:150);controls.target.set(0,0,0);controls.update();
      bodies.forEach(body=>body.button.setAttribute('aria-pressed','false'));
      document.getElementById('focus-name').textContent='태양계';document.getElementById('focus-type').textContent='SOLAR SYSTEM';
      document.getElementById('focus-description').textContent='태양과 여덟 행성의 움직임을 살펴보세요. 행성이나 아래 이름을 선택하면 가까이 다가갑니다.';
    }
    document.getElementById('reset-camera').addEventListener('click',()=>resetView());
    document.getElementById('top-view').addEventListener('click',()=>resetView(true));
    pauseButton.addEventListener('click',()=>{paused=!paused;updatePause();});
    document.getElementById('orbit-speed').addEventListener('input',event=>{speed=Number(event.target.value);document.getElementById('speed-value').textContent=`${speed}×`;});
    document.getElementById('show-orbits').addEventListener('change',event=>{orbitGroup.visible=event.target.checked;});
    document.getElementById('show-labels').addEventListener('change',event=>{labels.hidden=!event.target.checked;});
    controls.addEventListener('start',()=>{flight=null;});
    const raycaster=new THREE.Raycaster();let pointerStart=null;
    renderer.domElement.addEventListener('pointerdown',event=>{pointerStart={x:event.clientX,y:event.clientY};});
    renderer.domElement.addEventListener('pointerup',event=>{
      if(!pointerStart||Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)>5)return;
      const rect=renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),camera);
      const hits=raycaster.intersectObjects(bodies.map(body=>body.mesh),false);if(hits.length)goTo(bodies.find(body=>body.mesh===hits[0].object));pointerStart=null;
    });
    function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(stage);resize();
    const clock=new THREE.Clock(), position=new THREE.Vector3(), lastTarget=new THREE.Vector3();
    function animate(){
      const dt=Math.min(clock.getDelta(),.04);
      if(document.hidden)return;
      if(selected)lastTarget.copy(selected.mesh.position);
      bodies.slice(1).forEach(body=>{if(!paused){body.angle+=dt*body.speed*speed*.12;body.mesh.rotation.y+=dt*.12*speed;}body.mesh.position.set(Math.cos(body.angle)*body.distance,0,Math.sin(body.angle)*body.distance);});
      if(!paused){sunMaterial.uniforms.time.value+=dt;belt.rotation.y+=dt*.005*speed;}
      if(selected){
        const target=selected.mesh.position;
        camera.position.add(position.copy(target).sub(lastTarget));
        if(flight){const blend=1-Math.exp(-dt*3);controls.target.lerp(target,blend);camera.position.lerp(position.copy(target).add(flight.offset),blend);flight.progress+=dt;if(flight.progress>2.5)flight=null;}
        else controls.target.copy(target);
      }
      controls.update();
      bodies.forEach(body=>{position.copy(body.mesh.position);position.y+=body.radius+1;position.project(camera);body.label.hidden=position.z>1||position.z< -1||Math.abs(position.x)>1||Math.abs(position.y)>1;body.label.style.left=`${(position.x*.5+.5)*stage.clientWidth}px`;body.label.style.top=`${(-position.y*.5+.5)*stage.clientHeight}px`;});
      renderer.render(scene,camera);
    }
    renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();renderer.setAnimationLoop(null);loading.hidden=false;loading.querySelector('strong').textContent='3D 화면 연결이 중단되었습니다';loadMessage.textContent='페이지를 새로고침하면 다시 시작할 수 있습니다.';});
    animate();renderer.setAnimationLoop(animate);clearTimeout(slowLoad);loading.hidden=true;
  } catch(error) {
    clearTimeout(slowLoad);loading.querySelector('strong').textContent='3D 우주를 불러오지 못했습니다';
    loadMessage.textContent='인터넷 연결과 크롬의 그래픽 가속 설정을 확인한 뒤 새로고침해 주세요. 이 화면은 WebGL 2를 지원하는 브라우저가 필요합니다.';
    console.error(error);
  }
})();
