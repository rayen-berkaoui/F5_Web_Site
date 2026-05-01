/* ============================
   INTRO ANIMATION
============================ */
const intro = document.getElementById("intro");
const logo = document.getElementById("f5-logo");
const wipe = document.getElementById("wipe");
const frameWrapper = document.getElementById("frame-wrapper");

function playIntroAnimation() {
    wipe.classList.remove("active");
    intro.style.display = "flex";
    intro.style.opacity = "1";
    intro.style.visibility = "visible";

    // Collapse
    frameWrapper.classList.remove("expand");
    frameWrapper.classList.add("collapse");

    setTimeout(() => {
        frameWrapper.classList.remove("collapse");
        void frameWrapper.offsetWidth;

        // Expand
        frameWrapper.classList.add("expand");

        // Wipe
        setTimeout(() => {
            wipe.classList.add("active");
        }, 950);

        // Hide intro
        setTimeout(() => {
            intro.style.display = "none";
            document.body.classList.add("ready");
        }, 1600);

    }, 800);
}

logo.addEventListener("click", playIntroAnimation);
setTimeout(playIntroAnimation, 1000);


/* ============================
   SMOOTH SCROLL BUTTON
============================ */
const scrollBtn = document.getElementById("scrollBtn");

if (scrollBtn) {
  scrollBtn.addEventListener("click", () => {
    const projectsSection = document.getElementById("projects");
    if (projectsSection) {
      const targetPosition = projectsSection.offsetTop;
      const startPosition = window.scrollY;
      const distance = targetPosition - startPosition;
      const duration = 2000; // 2 seconds for smooth slow scroll
      let start = null;

      const animation = (currentTime) => {
        if (start === null) start = currentTime;
        const elapsed = currentTime - start;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function for smooth animation
        const easeProgress = progress < 0.5 
          ? 2 * progress * progress 
          : -1 + (4 - 2 * progress) * progress;
        
        window.scrollTo(0, startPosition + distance * easeProgress);
        
        if (progress < 1) {
          requestAnimationFrame(animation);
        }
      };
      
      requestAnimationFrame(animation);
    }
  });
}


/* ============================
   VIDEO HERO SECTION
============================ */
const heroVideo = document.getElementById("heroVideo");

// Video will autoplay and loop - removed timed display logic
// Video plays continuously on hero section


/* ============================
   PROJECT VIEWER
============================ */
const viewer = document.getElementById("project-viewer");
const viewerImages = document.getElementById("viewer-images");
const viewerClose = document.getElementById("viewer-close");

/* ===== DAR NAWARA HORIZONTAL MIX (E) ===== */

(function(){
  const overlay = document.getElementById('dar-panel-overlay');
  const track = document.getElementById('dar-track');
  const closeBtn = document.getElementById('dar-close');
  const prevBtn = document.querySelector('.dar-prev');
  const nextBtn = document.querySelector('.dar-next');
  const dotsWrap = document.getElementById('dar-dots');

  // image sources
  const imgs = [];
  for(let i=2;i<=20;i++){ imgs.push(`Nawara/${i}.jpg`); }

  // build cards and dots
function build() {
  track.innerHTML = '';
  dotsWrap.innerHTML = '';

  imgs.forEach((src, idx) => {

    const card = document.createElement('div');
    card.className = 'dar-card';
    card.dataset.index = idx;

    const img = document.createElement('img');
    img.src = src;
    img.alt = `DAR NAWARA ${idx+1}`;
    card.appendChild(img);
    track.appendChild(card);

    // Detect portrait vs landscape
    const detector = new Image();
    detector.onload = () => {
      if (detector.naturalHeight > detector.naturalWidth) {
        card.classList.add("portrait");
      } else {
        card.classList.add("landscape");
      }
    };
    detector.src = src;

    // build dots
    const dot = document.createElement('div');
    dot.className = 'dar-dot';
    dot.dataset.idx = idx;
    dotsWrap.appendChild(dot);
  });

  refreshActive();
}

  // open panel (call when clicking project card)
  function openPanel() {
    if(!track.children.length) build();
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden','false');
    // focus track for keyboard nav
    setTimeout(()=> track.focus(), 200);
    // center first item
    centerCard(0, true);
    document.body.style.overflow = 'hidden';
  }

  // close
  function closePanel() {
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
  }

  // center a card by index
  function centerCard(index, immediate=false){
    const card = track.children[index];
    if(!card) return;
    const trackRect = track.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const scrollLeft = track.scrollLeft;
    // compute target so card center aligns with track center
    const target = scrollLeft + (cardRect.left - trackRect.left) - (trackRect.width/2 - cardRect.width/2);
    if(immediate) track.scrollTo({ left: target });
    else track.scrollTo({ left: target, behavior:'smooth' });
    setTimeout(refreshActive, 220);
  }

  // update active visuals based on center position
  function refreshActive(){
    const children = Array.from(track.children);
    const trackRect = track.getBoundingClientRect();
    let closest = {dist: Infinity, idx: 0};
    children.forEach((c,i) => {
      const r = c.getBoundingClientRect();
      const center = r.left + r.width/2;
      const dist = Math.abs(center - (trackRect.left + trackRect.width/2));
      c.classList.remove('active');
      if(dist < closest.dist){ closest = {dist, idx: i}; }
    });
    // mark active
    const activeCard = children[closest.idx];
    if(activeCard) activeCard.classList.add('active');
    // update dots
    Array.from(dotsWrap.children).forEach((d,i)=> d.classList.toggle('active', i===closest.idx));
  }

  // wheel -> horizontal
  track.addEventListener('wheel', (e)=>{
    if(Math.abs(e.deltaX) > 0 || e.shiftKey) return; // allow natural horizontal
    e.preventDefault();
    track.scrollLeft += e.deltaY;
  }, { passive:false });

  // drag to scroll
  let isDown=false, startX, scrollStart;
  track.addEventListener('pointerdown', (e)=>{
    isDown = true;
    track.classList.add('dragging');
    startX = e.clientX;
    scrollStart = track.scrollLeft;
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', (e)=>{
    if(!isDown) return;
    const dx = e.clientX - startX;
    track.scrollLeft = scrollStart - dx;
  });
  track.addEventListener('pointerup', (e)=>{ isDown=false; track.classList.remove('dragging'); snapNearest(); });
  track.addEventListener('pointercancel', ()=>{ isDown=false; track.classList.remove('dragging'); snapNearest(); });

  // snap to nearest after interaction
  function snapNearest(){
    const children = Array.from(track.children);
    const trackRect = track.getBoundingClientRect();
    let closest = {dist: Infinity, idx: 0};
    children.forEach((c,i) => {
      const r = c.getBoundingClientRect();
      const center = r.left + r.width/2;
      const dist = Math.abs(center - (trackRect.left + trackRect.width/2));
      if(dist < closest.dist){ closest = {dist, idx: i}; }
    });
    centerCard(closest.idx);
  }

  // prev/next buttons
  prevBtn.addEventListener('click', () => {
    const idx = Math.max(0, getActiveIndex()-1);
    centerCard(idx);
  });
  nextBtn.addEventListener('click', () => {
    const idx = Math.min(track.children.length-1, getActiveIndex()+1);
    centerCard(idx);
  });

  function getActiveIndex(){
    const active = Array.from(track.children).findIndex(c => c.classList.contains('active'));
    return active>=0? active: 0;
  }

  // keyboard nav
  track.addEventListener('keydown', (e)=>{
    if(e.key === 'ArrowLeft') prevBtn.click();
    if(e.key === 'ArrowRight') nextBtn.click();
    if(e.key === 'Escape') closePanel();
  });

  // dots click
  dotsWrap.addEventListener('click', (e)=>{
    const dot = e.target.closest('.dar-dot');
    if(!dot) return;
    centerCard(parseInt(dot.dataset.idx,10));
  });

  // close button
  closeBtn.addEventListener('click', closePanel);

  // open on project card click (ensure card id exists)
  const card = document.getElementById('dar-nawara-card');
  if(card) card.addEventListener('click', openPanel);

  // auto-resize handler to re-center when layout changes
  window.addEventListener('resize', () => { setTimeout(refreshActive, 150); });

  // build once now (optional lazy build)
  // build();
})();


/* ============================
   SCROLL ANIMATIONS
============================ */
function updateScrollEffects() {
  const scrollY = window.scrollY;
  const heroOverlay = document.querySelector('.hero-overlay');
  const projectsSection = document.querySelector('#projects');
  const header = document.querySelector('.header');

  // Logo animation - show text and move left when scrolling
  if (header) {
    if (scrollY > 100) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }

  // Smooth fade of hero overlay as user scrolls down
  if (heroOverlay) {
    const fadeStart = 300;
    const fadeEnd = 800;
    const fadeRange = fadeEnd - fadeStart;
    
    if (scrollY < fadeStart) {
      heroOverlay.style.opacity = 1;
    } else if (scrollY > fadeEnd) {
      heroOverlay.style.opacity = 0;
      heroOverlay.style.pointerEvents = 'none';
    } else {
      const progress = (scrollY - fadeStart) / fadeRange;
      heroOverlay.style.opacity = 1 - progress;
      heroOverlay.style.pointerEvents = 'auto';
    }
  }

  // Header background fade in as you scroll
  if (header && scrollY > 50) {
    header.style.background = `rgba(59, 59, 59, ${Math.min(0.3 + (scrollY / 1000), 0.8)})`;
    header.style.boxShadow = `0 4px 30px rgba(0, 0, 0, ${Math.min(scrollY / 2000, 0.2)})`;
  } else if (header) {
    header.style.background = 'rgba(59, 59, 59, 0.3)';
    header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
  }

  // Projects section - elegant entrance animation
  if (projectsSection) {
    const projectsTop = projectsSection.offsetTop;
    const windowCenter = scrollY + window.innerHeight / 2;
    const distanceFromCenter = Math.abs(windowCenter - projectsTop);
    const fadeRange = 600;
    
    // Smooth entrance from bottom
    if (distanceFromCenter < fadeRange) {
      const progress = 1 - (distanceFromCenter / fadeRange);
      projectsSection.style.opacity = Math.min(progress + 0.3, 1);
      projectsSection.style.transform = `translateY(${20 * (1 - progress)}px)`;
    } else if (scrollY + window.innerHeight > projectsTop) {
      projectsSection.style.opacity = 1;
      projectsSection.style.transform = 'translateY(0)';
    }
    
    projectsSection.style.setProperty('--projects-opacity', Math.min(2 - distanceFromCenter / fadeRange, 1));
  }
}

window.addEventListener('scroll', updateScrollEffects, { passive: true });
updateScrollEffects(); // Initial call


/* ============================
   PORTFOLIO MODAL VIEWER
============================ */

(function() {
  const modal = document.getElementById('portfolioModal');
  const modalImage = document.getElementById('modalImage');
  const modalTitle = document.getElementById('modalTitle');
  const modalCounter = document.getElementById('modalCounter');
  const modalClose = document.getElementById('modalClose');
  const modalPrev = document.getElementById('modalPrev');
  const modalNext = document.getElementById('modalNext');
  const portfolioItems = document.querySelectorAll('.portfolio-item');

  let currentIndex = 0;
  const items = Array.from(portfolioItems);

  // Helper: Update modal display
  function updateModalDisplay() {
    if (items.length === 0) return;
    
    const item = items[currentIndex];
    const src = item.getAttribute('data-src');
    const title = item.getAttribute('data-title');

    modalImage.src = src;
    modalImage.alt = title;
    modalTitle.textContent = title;
    modalCounter.textContent = `${currentIndex + 1} / ${items.length}`;
  }

  // Helper: Open modal
  function openModal(index) {
    currentIndex = Math.max(0, Math.min(index, items.length - 1));
    updateModalDisplay();
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  // Helper: Close modal
  function closeModal() {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // Helper: Next image
  function goNext() {
    if (currentIndex < items.length - 1) {
      currentIndex++;
      updateModalDisplay();
    }
  }

  // Helper: Previous image
  function goPrev() {
    if (currentIndex > 0) {
      currentIndex--;
      updateModalDisplay();
    }
  }

  // Event: Portfolio items click
  portfolioItems.forEach((item, index) => {
    item.addEventListener('click', () => {
      openModal(index);
    });
  });

  // Event: Close button
  modalClose.addEventListener('click', closeModal);

  // Event: Next/Prev buttons
  modalNext.addEventListener('click', goNext);
  modalPrev.addEventListener('click', goPrev);

  // Event: Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('active')) return;

    if (e.key === 'ArrowRight') goNext();
    if (e.key === 'ArrowLeft') goPrev();
    if (e.key === 'Escape') closeModal();
  });

  // Event: Click outside modal to close
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
})();


/* ============================
   SCROLL REVEAL ANIMATIONS
============================ */

(function() {
  // Elements to reveal on scroll
  const revealElements = document.querySelectorAll(
    '.about-center-content, .stats-grid, .portfolio-grid, .contact-card'
  );

  // Intersection Observer for scroll reveal
  const observerOptions = {
    threshold: 0.15,
    rootMargin: '0px 0px -100px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.animation = 'fadeInUp 0.8s ease-out forwards';
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  revealElements.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    observer.observe(el);
  });
})();


/* ============================
   SMOOTH SCROLL NAVIGATION
============================ */

(function() {
  const navLinks = document.querySelectorAll('.navbar a, nav a');
  
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      
      // Only handle internal anchor links
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const target = document.querySelector(href);
        
        if (target) {
          const headerHeight = document.querySelector('.header').offsetHeight;
          const targetPosition = target.offsetTop - headerHeight;
          
          window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
          });
        }
      }
    });
  });
})();


/* ============================
   HOVER MICRO-INTERACTIONS
============================ */

(function() {
  // Card hover effects for smooth lift
  const hoverCards = document.querySelectorAll('.project-card, .contact-card, .stat-card, .portfolio-item');
  
  hoverCards.forEach(card => {
    card.addEventListener('mouseenter', function() {
      this.style.transform = this.style.transform.replace(/translateY\([^)]*\)/, 'translateY(-8px)');
    });

    card.addEventListener('mouseleave', function() {
      this.style.transform = this.style.transform.replace(/translateY\(-8px\)/, 'translateY(0)');
    });
  });
})();


/* ============================
   CAROUSEL AUTO-SCROLL DOTS
============================ */

(function() {
  const carouselTrack = document.getElementById('carouselTrack');
  const carouselDots = document.getElementById('carouselDots');
  
  if (!carouselTrack || !carouselDots) return;

  const cards = document.querySelectorAll('.carousel-card');
  
  // Build dots
  cards.forEach((_, index) => {
    const dot = document.createElement('div');
    dot.className = 'carousel-dot';
    if (index === 0) dot.classList.add('active');
    dot.setAttribute('data-index', index);
    
    dot.addEventListener('click', () => {
      const card = cards[index];
      carouselTrack.scrollTo({
        left: card.offsetLeft - (carouselTrack.offsetWidth / 2) + (card.offsetWidth / 2),
        behavior: 'smooth'
      });
      updateActiveDot(index);
    });
    
    carouselDots.appendChild(dot);
  });

  // Update active dot on scroll
  function updateActiveDot(index) {
    document.querySelectorAll('.carousel-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
    });
  }

  carouselTrack.addEventListener('scroll', () => {
    const scrollPos = carouselTrack.scrollLeft + (carouselTrack.offsetWidth / 2);
    
    cards.forEach((card, index) => {
      const cardCenter = card.offsetLeft + (card.offsetWidth / 2);
      
      if (Math.abs(cardCenter - scrollPos) < card.offsetWidth / 2) {
        updateActiveDot(index);
      }
    });
  });
})();

