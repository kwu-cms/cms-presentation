const CLASS_ORDER = ['八尾クラス', '高尾クラス', '井口クラス', '水野クラス', '山下クラス'];
const GROUP_ORDER = ['グループA', 'グループB', 'グループC'];

const CLASS_MAP = {
    '水野クラス': 'mizuno',
    '井口クラス': 'iguchi',
    '高尾クラス': 'takawo',
    '八尾クラス': 'yao',
    '山下クラス': 'yamashita'
};

const VENUE_MAP = {
    '八尾クラス': '832',
    '高尾クラス': '832',
    '井口クラス': '832',
    '水野クラス': '334',
    '山下クラス': '334'
};

function parseCSVLine(line) {
    const values = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            values.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    if (current.trim() || current === '') {
        values.push(current.trim());
    }
    return values;
}

function normalizeGroupName(group) {
    if (group === '1班') return 'グループA';
    if (group === '2班') return 'グループB';
    if (group === '3班') return 'グループC';
    return group;
}

function getClassCssClass(className) {
    return CLASS_MAP[className] || '';
}

function isBlankTheme(theme) {
    const text = (theme || '').trim();
    return !text || text.includes('提出待ち') || text.includes('未設定');
}

function createGroupCard(group) {
    const card = document.createElement('article');
    const classCss = getClassCssClass(group.class);
    card.className = `group-item class-${classCss}`;

    const meta = document.createElement('div');
    meta.className = 'group-meta';

    const classLabel = document.createElement('span');
    classLabel.className = 'group-class-label';
    classLabel.textContent = group.class;
    meta.appendChild(classLabel);

    const groupLabel = document.createElement('span');
    groupLabel.className = 'group-label';
    groupLabel.textContent = normalizeGroupName(group.group);
    meta.appendChild(groupLabel);
    card.appendChild(meta);

    const themeText = (group.theme || '').trim();
    if (!isBlankTheme(themeText)) {
        const theme = document.createElement('h3');
        theme.className = 'group-theme';
        theme.textContent = themeText;
        card.appendChild(theme);
    }

    const pdfUrl = (group.pdfUrl || '').trim();

    if (pdfUrl) {
        const frameLink = document.createElement('a');
        frameLink.className = 'pdf-frame-wrap';
        frameLink.href = pdfUrl;
        frameLink.target = '_blank';
        frameLink.rel = 'noopener noreferrer';
        frameLink.setAttribute('aria-label', `${normalizeGroupName(group.group)} の発表資料PDFを開く`);

        const iframe = document.createElement('iframe');
        iframe.src = `${pdfUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH&zoom=page-width`;
        iframe.title = '';
        iframe.loading = 'lazy';
        iframe.tabIndex = -1;
        frameLink.appendChild(iframe);
        card.appendChild(frameLink);
    }

    const actions = document.createElement('div');
    actions.className = 'group-actions';

    if (pdfUrl) {
        const button = document.createElement('a');
        button.className = 'group-materials-button';
        button.href = pdfUrl;
        button.target = '_blank';
        button.rel = 'noopener noreferrer';
        button.innerHTML = 'PDFを開く <svg class="btn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42 9.3-9.29H14V3zM5 5h6v2H7v10h10v-4h2v6H5V5z"/></svg>';
        actions.appendChild(button);
    }

    card.appendChild(actions);
    return card;
}

function buildClassFilter(activeClass) {
    const nav = document.getElementById('class-filter');
    if (!nav) return;
    nav.innerHTML = '';

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.textContent = 'すべて';
    allBtn.dataset.class = 'all';
    if (!activeClass || activeClass === 'all') allBtn.classList.add('is-active');
    allBtn.addEventListener('click', () => filterClasses('all'));
    nav.appendChild(allBtn);

    CLASS_ORDER.forEach((className) => {
        const slug = getClassCssClass(className);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = className.replace('クラス', '');
        btn.dataset.class = slug;
        if (activeClass === slug) btn.classList.add('is-active');
        btn.addEventListener('click', () => filterClasses(slug));
        nav.appendChild(btn);
    });
}

function filterClasses(slug) {
    buildClassFilter(slug);
    document.querySelectorAll('.class-block').forEach((block) => {
        const match = slug === 'all' || block.dataset.class === slug;
        block.hidden = !match;
    });
    if (slug !== 'all') {
        const target = document.querySelector(`.class-block[data-class="${slug}"]`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function initScrollReveal() {
    const nodes = document.querySelectorAll('.group-item');
    if (!('IntersectionObserver' in window)) {
        nodes.forEach((el) => el.classList.add('reveal-visible'));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('reveal-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });
    nodes.forEach((el) => observer.observe(el));
}

async function loadCSV() {
    const container = document.getElementById('list-container');
    try {
        const response = await fetch('data/data_2026.csv');
        if (!response.ok) {
            throw new Error(`data_2026.csv が見つかりません (${response.status})`);
        }
        const text = await response.text();
        const lines = text.trim().split('\n');
        const cardsData = [];

        for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            if (!line.trim()) continue;
            const values = parseCSVLine(line);
            if (values.length >= 3) {
                cardsData.push({
                    class: values[0],
                    group: values[1],
                    theme: values[2],
                    presentationUrl: values[3] || '',
                    materialsUrl: values[4] || '',
                    pdfUrl: values[5] || ''
                });
            }
        }

        const classesData = {};
        cardsData.forEach((card) => {
            if (!classesData[card.class]) classesData[card.class] = [];
            classesData[card.class].push(card);
        });

        container.innerHTML = '';
        CLASS_ORDER.forEach((className) => {
            const groups = classesData[className] || [];
            if (!groups.length) return;

            const sorted = GROUP_ORDER.map((g) =>
                groups.find((item) => normalizeGroupName(item.group) === g)
            ).filter((group) => group && (!isBlankTheme(group.theme) || (group.pdfUrl || '').trim()));

            if (!sorted.length) return;

            const block = document.createElement('section');
            block.className = 'class-block';
            block.dataset.class = getClassCssClass(className);
            block.id = `class-${getClassCssClass(className)}`;

            const venue = VENUE_MAP[className] || '';
            const head = document.createElement('div');
            head.className = 'class-block-head';
            head.innerHTML = `
                <h3 class="class-block-title">
                    <span class="class-swatch" aria-hidden="true"></span>${className}
                    <span class="class-venue">${venue}教室</span>
                </h3>
            `;
            block.appendChild(head);

            const row = document.createElement('div');
            row.className = 'groups-row';
            sorted.forEach((group) => row.appendChild(createGroupCard(group)));
            block.appendChild(row);
            container.appendChild(block);
        });

        buildClassFilter('all');
        initScrollReveal();
        initSlideCarousel(orderedSlideGroups(cardsData));
    } catch (error) {
        console.error(error);
        container.innerHTML = `
            <div class="error-box">
                <strong>データの読み込みに失敗しました</strong>
                <p>${error.message}</p>
            </div>
        `;
    }
}

function orderedSlideGroups(cardsData) {
    const byClass = {};
    cardsData.forEach((card) => {
        if (!byClass[card.class]) byClass[card.class] = [];
        byClass[card.class].push(card);
    });

    const slides = [];
    CLASS_ORDER.forEach((className) => {
        const groups = byClass[className] || [];
        GROUP_ORDER.forEach((groupName) => {
            const item = groups.find((group) => normalizeGroupName(group.group) === groupName);
            if (!item || !(item.pdfUrl || '').trim()) return;
            slides.push(item);
        });
    });
    for (let i = slides.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [slides[i], slides[j]] = [slides[j], slides[i]];
    }
    return slides;
}

function thumbnailUrl(pdfUrl) {
    const file = pdfUrl.split('/').pop().replace(/\.pdf$/i, '');
    return `images/2026/${file}.jpg`;
}

function createSlideCard(group, clone) {
    const link = document.createElement('a');
    link.className = `slide-card class-${getClassCssClass(group.class)}`;
    link.href = group.pdfUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const title = (group.theme || '').trim();
    link.setAttribute('aria-label', `${group.class} ${normalizeGroupName(group.group)} ${title}のPDFを開く`);
    if (clone) {
        link.tabIndex = -1;
        link.setAttribute('aria-hidden', 'true');
    }

    const image = document.createElement('img');
    image.src = thumbnailUrl(group.pdfUrl);
    image.alt = '';
    image.loading = 'lazy';
    link.appendChild(image);

    const body = document.createElement('div');
    body.className = 'slide-card-body';

    const meta = document.createElement('p');
    meta.className = 'slide-card-meta';
    const classLabel = document.createElement('span');
    classLabel.className = 'slide-card-class';
    classLabel.textContent = group.class.replace('クラス', '');
    const groupLabel = document.createElement('span');
    groupLabel.className = 'slide-card-group';
    groupLabel.textContent = normalizeGroupName(group.group);
    meta.append(classLabel, groupLabel);

    const theme = document.createElement('p');
    theme.className = 'slide-card-theme';
    theme.textContent = title;
    body.append(meta, theme);
    link.appendChild(body);
    return link;
}

function initSlideCarousel(groups) {
    const section = document.getElementById('slide-carousel');
    const track = document.getElementById('slide-carousel-track');
    if (!section || !track || !groups.length) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = groups.length;
    let index = 0;
    let timer = 0;
    let animating = false;
    let swiped = false;

    function visibleCount() {
        if (window.innerWidth <= 700) return 1;
        if (window.innerWidth <= 1100) return 3;
        return 5;
    }

    function pitch() {
        const card = track.querySelector('.slide-card');
        if (!card) return 0;
        const styles = getComputedStyle(track);
        const gap = parseFloat(styles.columnGap || styles.gap) || 0;
        return card.getBoundingClientRect().width + gap;
    }

    function place(instant) {
        track.classList.toggle('is-instant', instant);
        track.style.transform = `translate3d(${-index * pitch()}px, 0, 0)`;
        if (instant) {
            track.getBoundingClientRect();
            track.classList.remove('is-instant');
        }
    }

    function go(delta) {
        if (animating || !delta) return;
        const next = index + delta;
        if (next < 0) {
            index = count;
            place(true);
            requestAnimationFrame(() => {
                index = count - 1;
                animating = !reduced;
                place(reduced);
                if (reduced) animating = false;
            });
            return;
        }
        if (next > count) return;
        index = next;
        if (reduced) {
            if (index >= count) index = 0;
            place(true);
            return;
        }
        animating = true;
        place(false);
    }

    track.replaceChildren();
    groups.forEach((group) => track.appendChild(createSlideCard(group, false)));
    groups.forEach((group) => track.appendChild(createSlideCard(group, true)));
    section.style.setProperty('--carousel-visible', String(visibleCount()));
    section.hidden = false;

    track.addEventListener('transitionend', (event) => {
        if (event.target !== track || event.propertyName !== 'transform') return;
        animating = false;
        if (index >= count) {
            index %= count;
            place(true);
        }
    });

    section.querySelectorAll('.slide-chevron').forEach((button) => {
        button.addEventListener('click', () => {
            go(Number(button.dataset.dir));
            restart();
        });
    });

    const viewport = section.querySelector('.slide-viewport');
    let pointerX = null;
    viewport.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        pointerX = event.clientX;
    });
    viewport.addEventListener('pointerup', (event) => {
        if (pointerX == null) return;
        const delta = event.clientX - pointerX;
        pointerX = null;
        if (Math.abs(delta) < 48) return;
        swiped = true;
        go(delta < 0 ? 1 : -1);
        restart();
    });
    viewport.addEventListener('pointercancel', () => {
        pointerX = null;
    });
    viewport.addEventListener('click', (event) => {
        if (!swiped) return;
        event.preventDefault();
        event.stopPropagation();
        swiped = false;
    }, true);

    function stop() {
        window.clearInterval(timer);
        timer = 0;
    }

    function start() {
        if (reduced || document.hidden) return;
        stop();
        timer = window.setInterval(() => go(1), 3800);
    }

    function restart() {
        stop();
        start();
    }

    section.addEventListener('mouseenter', stop);
    section.addEventListener('mouseleave', start);
    section.addEventListener('focusin', stop);
    section.addEventListener('focusout', (event) => {
        if (!section.contains(event.relatedTarget)) start();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else start();
    });

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
            section.style.setProperty('--carousel-visible', String(visibleCount()));
            place(true);
        }, 120);
    });

    requestAnimationFrame(() => {
        place(true);
        start();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadCSV();
});
