'use strict';

// Car catalog with names that will also be used to fetch images
const CARS = [
  { id: 'xuv700', name: 'Mahindra XUV700', category: 'suv', pricePerDay: 4200 },
  { id: 'hector', name: 'MG Hector', category: 'suv', pricePerDay: 4000 },
  { id: 'seltos', name: 'Kia Seltos', category: 'compact-suv', pricePerDay: 3200 },
  { id: 'creta', name: 'Hyundai Creta', category: 'compact-suv', pricePerDay: 3300 },
  { id: 'baleno', name: 'Maruti Baleno', category: 'hatchback', pricePerDay: 2200 },
  { id: 'i20', name: 'Hyundai i20', category: 'hatchback', pricePerDay: 2300 },
];

// Utilities
const qs = (sel, el=document) => el.querySelector(sel);
const qsa = (sel, el=document) => Array.from(el.querySelectorAll(sel));
const formatINR = n => `₹${n.toLocaleString('en-IN')}`;
const fmtDate = iso => {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString();
  } catch { return '—'; }
};

// Compute image URL from car name (external dynamic source)
function carImageUrl(name){
  // Use Unsplash's dynamic image endpoint for demo purposes
  const q = encodeURIComponent(`${name} car`);
  return `https://source.unsplash.com/800x450/?${q}`;
}

// Render car grid
function renderCars(filter='all'){
  const grid = qs('#carGrid');
  grid.innerHTML = '';

  const filtered = filter === 'all' ? CARS : CARS.filter(c => c.category === filter);
  filtered.forEach((car, idx) => {
    const card = document.createElement('article');
    card.className = 'card reveal';
    card.style.animationDelay = `${idx * 80}ms`;
    card.innerHTML = `
      <div class="card-media">
        <img src="${carImageUrl(car.name)}" alt="${car.name}">
        <span class="badge">${car.category.replace('-', ' ').toUpperCase()}</span>
      </div>
      <div class="card-body">
        <div>
          <div class="car-name">${car.name}</div>
        </div>
        <div class="price">${formatINR(car.pricePerDay)}/day</div>
      </div>
      <div class="card-actions">
        <a href="#booking" class="btn btn-primary" data-book="${car.id}">Select</a>
      </div>
    `;
    grid.appendChild(card);
  });
  wireSelectButtons();
  revealOnScroll();
}

function wireSelectButtons(){
  qsa('[data-book]').forEach(btn => {
    btn.addEventListener('click', ev => {
      const id = ev.currentTarget.getAttribute('data-book');
      const car = CARS.find(c => c.id === id);
      if (!car) return;
      selectCar(car);
    });
  });
}

// Booking state
let selectedCar = null;
function selectCar(car){
  selectedCar = car;
  qs('#selectedCarId').value = car.id;
  qs('#selectedCarTitle').textContent = `Booking — ${car.name}`;
  qs('#selectedCarPrice').textContent = `${formatINR(car.pricePerDay)}/day`;
  qs('#submitBtn').disabled = false;
  // Scroll to form smoothly
  document.querySelector('#booking').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Filters
function wireFilters(){
  qsa('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      qsa('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderCars(btn.dataset.filter);
    });
  });
}

// Days and total calculation
function computeDays(){
  const s = qs('#pickupDate').value ? new Date(qs('#pickupDate').value) : null;
  const e = qs('#returnDate').value ? new Date(qs('#returnDate').value) : null;
  if (!s || !e) return 0;
  const ms = e.getTime() - s.getTime();
  const d = Math.ceil(ms / (1000*60*60*24));
  return Math.max(0, d);
}

function updateSummary(){
  const days = computeDays();
  qs('#daysCount').textContent = String(days);
  const price = selectedCar ? selectedCar.pricePerDay : 0;
  qs('#totalPrice').textContent = formatINR(days * price);
}

['#pickupDate','#returnDate'].forEach(sel => {
  document.addEventListener('change', e => {
    if (e.target && e.target.matches(sel)) updateSummary();
  });
});

// Form submission
function toast(msg){
  const el = qs('#toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2500);
}

function wireForm(){
  const form = qs('#bookingForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedCar){ toast('Please select a car first.'); return; }

    const payload = {
      carId: selectedCar.id,
      carName: selectedCar.name,
      fullName: qs('#fullName').value.trim(),
      phone: qs('#phone').value.trim(),
      email: qs('#email').value.trim(),
      pickupLocation: qs('#pickupLocation').value.trim(),
      pickupDate: qs('#pickupDate').value,
      returnDate: qs('#returnDate').value,
      days: computeDays(),
      total: computeDays() * selectedCar.pricePerDay
    };

    try{
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Request failed');
      const data = await res.json();
      toast('Booking requested successfully!');
      form.reset();
      selectedCar = null;
      qs('#selectedCarTitle').textContent = 'Select a car to book';
      qs('#selectedCarPrice').textContent = '—';
      qs('#submitBtn').disabled = true;
      updateSummary();
      console.log('Created booking', data);
      // Refresh history list
      await loadHistory();
    } catch(err){
      console.error(err);
      toast('Something went wrong. Please try again.');
    }
  });
}

// Reveal-on-scroll animation
function revealOnScroll(){
  const els = qsa('.reveal');
  const vh = window.innerHeight;
  els.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < vh - 40){ el.classList.add('in'); }
  });
}

window.addEventListener('scroll', revealOnScroll, { passive: true });

// History: fetch and render
async function loadHistory(){
  try{
    const res = await fetch('/api/bookings');
    if (!res.ok) throw new Error('Failed to load history');
    const list = await res.json();
    renderHistory(list);
  } catch(err){
    console.error(err);
  }
}

function renderHistory(items){
  const tbody = qs('#historyTable tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  // Items are objects with fields we sent plus id/createdAt
  items
    .slice()
    .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))
    .forEach(it => {
      const tr = document.createElement('tr');
      const total = typeof it.total === 'number' ? it.total : Number(it.total || 0);
      tr.innerHTML = `
        <td>${fmtDate(it.createdAt)}</td>
        <td>${it.carName || it.carId || '—'}</td>
        <td>${fmtDate(it.pickupDate)}</td>
        <td>${fmtDate(it.returnDate)}</td>
        <td>${it.days ?? '—'}</td>
        <td>${formatINR(total)}</td>
      `;
      tbody.appendChild(tr);
    });
}

// Init
(function init(){
  // Year
  const y = new Date().getFullYear();
  const yEl = document.getElementById('year'); if (yEl) yEl.textContent = y;
  // Wire
  wireFilters();
  wireForm();
  // Initial render
  renderCars('all');
  updateSummary();
  // Load booking history
  loadHistory();
})();
