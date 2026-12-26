(() => {
  "use strict";
  const PETS = [
    { id:"cat", name:"虎斑貓", emoji:"🐱" },
    { id:"dog", name:"黃金獵犬", emoji:"🐕" },
    { id:"rabbit", name:"小白兔", emoji:"🐰" },
    { id:"hamster", name:"小倉鼠", emoji:"🐹" },
    { id:"shiba", name:"柴犬", emoji:"🐶" },
    { id:"parrot", name:"小鸚鵡", emoji:"🦜" }
  ];
  const LEVELS = [
    { name:"客廳大搜索", scene:"🛋️", seconds:60, tip:"沙發、窗簾和抱枕附近都要找找！", items:[["🛋️","沙發"],["🪟","窗簾"],["🧸","抱枕"],["🪴","盆栽"],["📚","書架"],["🧺","洗衣籃"],["🪑","椅子"],["🖼️","畫框"],["🧦","襪子"],["📦","紙箱"],["🧶","毛線球"],["🪵","小桌"]]},
    { name:"祕密花園", scene:"🌷", seconds:50, tip:"花叢、花盆或樹木後方藏著線索。", items:[["🪴","花盆"],["🌼","花朵"],["🧺","籃子"],["🌳","大樹"],["📦","木箱"],["🪨","石頭"],["🌿","草叢"],["🍄","蘑菇"],["🌵","仙人掌"],["🪵","花壇木"],["🍃","樹葉"],["🦋","蝴蝶"]]},
    { name:"公園冒險", scene:"🌳", seconds:40, tip:"公園裡有更多物件，別被其他動物分心！", items:[["🛝","溜滑梯"],["🌳","大樹"],["⚽","足球"],["🪁","風箏"],["🪑","長椅"],["🗑️","垃圾桶"],["🦆","小鴨"],["🌸","花叢"],["🚲","腳踏車"],["🧃","飲料"],["🪨","石頭"],["🎒","背包"]]},
    { name:"神祕森林", scene:"🌲", seconds:35, tip:"森林裡遮蔽物更多，請仔細觀察！", items:[["🌲","松樹"],["🍄","蘑菇"],["🪵","倒木"],["🪨","岩石"],["🌿","藤蔓"],["🦉","貓頭鷹"],["🕸️","蜘蛛網"],["🌳","老樹"],["🍂","落葉"],["🪹","鳥巢"],["🦔","刺蝟"],["🌱","嫩芽"]]},
    { name:"魔法城堡", scene:"🏰", seconds:30, tip:"最難的關卡！留意城堡裡每個小角落。", items:[["🏰","城堡"],["🗝️","鑰匙"],["🛡️","盾牌"],["🕯️","燭台"],["📜","卷軸"],["💎","寶石"],["🪞","魔鏡"],["👑","皇冠"],["🧙","魔法師"],["🧪","藥水"],["📚","古書"],["🪜","梯子"]]}
  ];
  const $ = id => document.getElementById(id);
  const state = { pet:PETS[0], level:0, score:0, seconds:60, errors:0, hints:0, targetIndex:-1, timer:null, locked:false, levelScores:[] };
  const homeScreen=$("homeScreen"), gameScreen=$("gameScreen"), resultScreen=$("resultScreen");
  const petPicker=$("petPicker"), scene=$("scene");
  let toastTimer=null;

  function toast(message){
    const el=$("toast"); el.textContent=message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2100);
  }
  function showScreen(which){
    homeScreen.classList.toggle("hidden",which!=="home");
    gameScreen.classList.toggle("hidden",which!=="game");
    resultScreen.classList.toggle("hidden",which!=="result");
  }
  function loadProgress(){
    try { return JSON.parse(localStorage.getItem("findMyPetProgress")||"{}"); } catch { return {}; }
  }
  function saveProgress(){
    const old=loadProgress();
    const best=Math.max(Number(old.bestScore)||0,state.score);
    const unlocked=Math.max(Number(old.unlocked)||1,state.level+1);
    try { localStorage.setItem("findMyPetProgress",JSON.stringify({bestScore:best,unlocked:Math.min(5,unlocked),pet:state.pet.id})); } catch {}
  }
  function renderPets(){
    petPicker.innerHTML="";
    PETS.forEach(pet=>{
      const b=document.createElement("button"); b.type="button";
      b.className="pet-choice"+(state.pet.id===pet.id?" selected":"");
      b.setAttribute("aria-pressed",String(state.pet.id===pet.id));
      b.innerHTML=`<span class="pet-emoji" aria-hidden="true">${pet.emoji}</span><span class="pet-label">${pet.name}</span>`;
      b.addEventListener("click",()=>{state.pet=pet;renderPets();});
      petPicker.appendChild(b);
    });
  }
  function updateStats(){
    $("levelStat").textContent=`${state.level+1} / ${LEVELS.length}`;
    $("timerStat").textContent=`${state.seconds} 秒`;
    $("totalStat").textContent=state.score;
    $("targetName").textContent=`${state.pet.emoji} ${state.pet.name}`;
    $("levelName").textContent=LEVELS[state.level].name;
    $("hintCount").textContent=state.hints;
  }
  function clearTimer(){ if(state.timer){clearInterval(state.timer);state.timer=null;} }
  function startGame(level=0){
    clearTimer();
    state.level=level; state.seconds=LEVELS[level].seconds; state.errors=0; state.hints=0; state.locked=false;
    const items=LEVELS[level].items;
    state.targetIndex=Math.floor(Math.random()*items.length);
    $("sceneTitle").textContent=LEVELS[level].name;
    $("sceneTip").textContent=LEVELS[level].tip;
    $("sceneEmoji").textContent=LEVELS[level].scene;
    $("feedback").textContent="點選物件，看看寵物躲在哪裡！";
    scene.innerHTML="";
    items.forEach((item,index)=>{
      const b=document.createElement("button"); b.type="button"; b.className="scene-item";
      b.dataset.index=String(index);
      b.setAttribute("aria-label",item[1]);
      b.innerHTML=`<span class="object-emoji" aria-hidden="true">${item[0]}</span><span class="object-label">${item[1]}</span>`;
      b.addEventListener("click",()=>chooseItem(index,b));
      scene.appendChild(b);
    });
    updateStats(); showScreen("game");
    state.timer=setInterval(()=>{
      if(state.locked)return;
      state.seconds--; updateStats();
      if(state.seconds<=0) finish(false);
    },1000);
  }
  function chooseItem(index,button){
    if(state.locked)return;
    if(index===state.targetIndex){
      state.locked=true;
      button.classList.add("found");
      button.innerHTML=`<span class="object-emoji">${state.pet.emoji}</span><span class="object-label">找到${state.pet.name}！</span>`;
      [...scene.children].forEach(b=>b.disabled=true);
      $("feedback").textContent=`找到了！你真是觀察小達人！`;
      finish(true);
    } else {
      state.errors++;
      button.classList.add("wrong");
      button.disabled=true;
      $("feedback").textContent="這裡沒有牠，再找找其他地方！";
      setTimeout(()=>button.classList.remove("wrong"),350);
    }
  }
  function useHint(){
    if(state.locked)return;
    state.hints++;
    const target=scene.querySelector(`[data-index="${state.targetIndex}"]`);
    target.classList.add("revealed");
    $("feedback").textContent=`提示：目標藏在「${LEVELS[state.level].items[state.targetIndex][1]}」附近！`;
    updateStats();
    toast("已標示一個提示位置，提示會影響本關得分。");
  }
  function finish(won){
    clearTimer(); state.locked=true;
    if(won){
      const points=Math.max(0,100+state.seconds*5-state.errors*10-state.hints*20);
      state.score+=points; state.levelScores[state.level]=points; saveProgress();
      const stars=points>=200?3:points>=100?2:1;
      $("resultIcon").textContent=stars===3?"🏆":stars===2?"🎉":"🐾";
      $("resultEyebrow").textContent="挑戰完成";
      $("resultTitle").textContent=state.level===LEVELS.length-1?"全部關卡完成！":"找到寵物了！";
      $("resultMessage").textContent=`你在「${LEVELS[state.level].name}」成功找到${state.pet.name}。`;
      $("resultScore").textContent=points;
      $("resultStars").textContent="⭐".repeat(stars)+"☆".repeat(3-stars);
      $("nextButton").classList.toggle("hidden",state.level>=LEVELS.length-1);
      $("againButton").textContent="再玩一次";
    }else{
      $("resultIcon").textContent="⏰"; $("resultEyebrow").textContent="時間到囉";
      $("resultTitle").textContent="這次差一點點！";
      $("resultMessage").textContent=`別灰心，再試一次就有機會找到${state.pet.name}。`;
      $("resultScore").textContent="0"; $("resultStars").textContent="—";
      $("nextButton").classList.add("hidden"); $("againButton").textContent="重新挑戰";
    }
    showScreen("result");
  }
  $("startButton").addEventListener("click",()=>{state.score=0;state.levelScores=[];startGame(0);});
  $("hintButton").addEventListener("click",useHint);
  $("restartButton").addEventListener("click",()=>startGame(state.level));
  $("nextButton").addEventListener("click",()=>startGame(Math.min(LEVELS.length-1,state.level+1)));
  $("againButton").addEventListener("click",()=>startGame(state.level));
  function goHome(){clearTimer();showScreen("home");}
  $("homeButton").addEventListener("click",goHome);
  $("resultHomeButton").addEventListener("click",goHome);
  renderPets();
})();