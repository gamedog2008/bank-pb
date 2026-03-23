const TS_URL = 'httpsapi.tushare.pro';
const ALL_BANKS = {'601398''工商银行','601288''农业银行','601939''建设银行','601988''中国银行','601328''交通银行','601658''邮储银行','600036''招商银行','601166''兴业银行','601998''中信银行','600000''浦发银行','600016''民生银行','601818''光大银行','000001''平安银行','601916''浙商银行','600015''华夏银行','600919''江苏银行','600926''杭州银行','601169''北京银行','601009''南京银行','002142''宁波银行','601229''上海银行','601838''成都银行','601577''长沙银行','601963''重庆银行','601665''齐鲁银行','600908''无锡银行','600916''常熟银行','601077''渝农商行','601528''瑞丰银行','002807''江阴银行','002839''张家港行','002936''郑州银行','002948''青岛银行','002956''苏州银行','002958''青农商行','603323''苏农银行','601860''紫金银行','601997''贵阳银行','600928''西安银行','601162''天水银行','601093''广州银行','601128''常熟银行'};

let sortConfig = { key null, asc true };

 初始化与本地存储
function getStore(key, defaultVal) {
    const val = localStorage.getItem(key);
    return val  JSON.parse(val)  defaultVal;
}
function setStore(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

async function syncAllData() {
    const token = getStore('ts_token', '');
    const myCodes = getStore('my_bank_list', Object.keys(ALL_BANKS));
    if (!token) { alert(请先配置 Tushare Token); return; }

    const container = document.getElementById('progress-container');
    const fill = document.getElementById('progress-fill');
    const text = document.getElementById('progress-text');
    container.style.display = 'flex';

    const endStr = new Date().toISOString().slice(0, 10).replace(-g, '');
    const startStr = (new Date().getFullYear() - 5) + 0101;

    for (let i = 0; i  myCodes.length; i++) {
        const code = myCodes[i];
        const tsCode = code.startsWith('6')  `${code}.SH`  `${code}.SZ`;
        
        try {
            const r = await fetch(TS_URL, {
                method 'POST',
                body JSON.stringify({ api_name 'daily_basic', token, params { ts_code tsCode, start_date startStr, end_date endStr }, fields 'pb,close,dv_ratio' })
            });
            const j = await r.json();
            if (j.code === 0 && j.data.items.length  0) {
                const items = j.data.items;
                const curPB = items[0][0], curPrice = items[0][1], curDV = items[0][2];
                let pbList = items.map(x = x[0]).filter(v = v  0 && v  5).sort((a,b)=a-b);
                
                 5% 裁剪去噪
                const trim = Math.floor(pbList.length  0.05);
                const clean = pbList.slice(trim, pbList.length - trim);
                const pct = ((pbList.filter(v = v  curPB).length  pbList.length)  100).toFixed(1);

                setStore(`cache_${code}`, { price curPrice.toFixed(2), pb curPB.toFixed(3), stat `${clean[0].toFixed(2)}-${clean[clean.length-1].toFixed(2)} (${pct}%)`, dv curDV });
            }
        } catch (e) { console.error(e); }

        const progress = Math.round(((i + 1)  myCodes.length)  100);
        fill.style.width = `${progress}%`;
        text.innerText = `${progress}%`;
        await new Promise(r = setTimeout(r, 400));
    }
    container.style.display = 'none';
    renderTable();
}

function renderTable() {
    let myCodes = getStore('my_bank_list', Object.keys(ALL_BANKS));
    const tbody = document.getElementById('main-table');
    
    if (sortConfig.key) {
        myCodes.sort((a, b) = {
            const cacheA = getStore(`cache_${a}`, {pb0, dv0});
            const cacheB = getStore(`cache_${b}`, {pb0, dv0});
            let vA = sortConfig.key === 'pb'  parseFloat(cacheA.pb)  parseFloat(cacheA.dv);
            let vB = sortConfig.key === 'pb'  parseFloat(cacheB.pb)  parseFloat(cacheB.dv);
            return sortConfig.asc  vA - vB  vB - vA;
        });
    }

    tbody.innerHTML = myCodes.map(code = {
        const cache = getStore(`cache_${code}`, { price'---', pb'---', stat'待同步', dv 0 });
        let pctClass = '';
        if (cache.stat.includes('(')) {
            const v = parseFloat(cache.stat.split('(')[1]);
            if (v = 20) pctClass = 'pct-low'; else if (v = 80) pctClass = 'pct-high';
        }
        return `tr
            td${ALL_BANKS[code]}td
            td class=hide-mobile${cache.price}td
            td style=font-weightbold${cache.pb}td
            td class=hide-mobile0.7td
            tdspan class=stat-box ${pctClass}${cache.stat}spantd
            td class=dv-val${cache.dv  cache.dv.toFixed(2)+'%'  '---'}td
            tdbutton class=btn-del onclick=deleteBank('${code}')×buttontd
        tr`;
    }).join('');
    updateSelector();
}

function deleteBank(code) {
    let list = getStore('my_bank_list', []);
    setStore('my_bank_list', list.filter(c = c !== code));
    renderTable();
}

function updateSelector() {
    const list = getStore('my_bank_list', []);
    document.getElementById('bank-selector').innerHTML = Object.keys(ALL_BANKS)
        .filter(c = !list.includes(c))
        .map(c = `option value=${c}${ALL_BANKS[c]}option`).join('');
}

document.getElementById('add-btn').onclick = () = {
    const code = document.getElementById('bank-selector').value;
    let list = getStore('my_bank_list', []);
    if (code && !list.includes(code)) { list.push(code); setStore('my_bank_list', list); renderTable(); }
};

document.getElementById('token-btn').onclick = () = {
    const t = prompt(输入 Tushare Token);
    if (t) { setStore('ts_token', t); syncAllData(); }
};

document.getElementById('header-pb').onclick = () = { sortConfig.key='pb'; sortConfig.asc=!sortConfig.asc; renderTable(); };
document.getElementById('header-dv').onclick = () = { sortConfig.key='dv'; sortConfig.asc=!sortConfig.asc; renderTable(); };

 初始化
(async () = {
    renderTable();
    if (getStore('ts_token', '')) syncAllData();
})();