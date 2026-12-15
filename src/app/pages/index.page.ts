import { ChangeDetectionStrategy, Component, PendingTasks, afterRenderEffect, computed, inject } from '@angular/core';
import { canRemoveCard } from '../domain/compare';
import { formatDiffPct, productLabel } from '../domain/format';
import { ComparisonType, MAX_CARDS } from '../domain/models';
import { formatCentsField, formatNumber } from '../domain/money';
import { TYPE_ORDER } from '../domain/rules';
import { ActiveField, ComparatorStore } from '../application/stores/comparator.store';
import { CalcWheelComponent } from '../components/shared/calc-wheel/calc-wheel.component';
import { CowCelebrationComponent } from '../components/shared/cow-celebration/cow-celebration.component';
import { CowHeaderComponent, CowMood } from '../components/shared/cow-header/cow-header.component';
import { DashedEllipseComponent } from '../components/shared/dashed-ellipse/dashed-ellipse.component';
import { TrashIconComponent } from '../components/shared/trash-icon/trash-icon.component';
import { TypeIconComponent } from '../components/shared/type-icon/type-icon.component';
import { WatermarkComponent } from '../components/shared/watermark/watermark.component';

interface TypeMeta {
  label: string;
  suf: string;
  qtyLabel: string;
}

const TYPE_META: Record<ComparisonType, TypeMeta> = {
  peso: { label: 'Peso', suf: '/kg', qtyLabel: 'QUANT.' },
  liquido: { label: 'Líquido', suf: '/L', qtyLabel: 'QUANT.' },
  unidade: { label: 'Unidade', suf: '/un', qtyLabel: 'QUANT.' },
  papel: { label: 'Papel', suf: '/100 m', qtyLabel: 'M/ROLO' },
  comprimento: { label: 'Compr.', suf: '/m', qtyLabel: 'COMPR.' },
};

const LETTERS = 'ABCDEFGHIJKLMNOPQRST';

const CONFETTI_COLORS = ['var(--btn)', 'var(--acc)', '#FFD76A', 'var(--win)', '#F3C9B0'];
const CONFETTI_DELAYS = ['0.00s', '0.18s', '0.36s', '0.54s', '0.72s', '0.90s'];

@Component({
  selector: 'app-index-page',
  imports: [CalcWheelComponent, CowCelebrationComponent, CowHeaderComponent, DashedEllipseComponent, TrashIconComponent, TypeIconComponent, WatermarkComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './index.page.html',
})
export class IndexPage {
  protected readonly store = inject(ComparatorStore);
  protected readonly maxCards = MAX_CARDS;
  protected readonly confetti = Array.from({ length: 14 }, (_, i) => ({
    left: `${6 + i * 7}%`,
    bg: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    delay: CONFETTI_DELAYS[i % CONFETTI_DELAYS.length],
    round: i % 3 === 0,
  }));

  private swipeStartX: number | null = null;

  protected readonly types = computed(() => {
    const activeType = this.store.type();
    return TYPE_ORDER.map((k) => ({
      value: k,
      label: TYPE_META[k].label,
      on: k === activeType,
    }));
  });

  protected readonly vm = computed(() => {
    const type = this.store.type();
    const meta = TYPE_META[type];
    const cards = this.store.cards();
    const res = this.store.result();
    const rule = this.store.rule();
    const activeId = this.store.activeId();
    const field = this.store.field();

    const calc = this.store.calc() && res.ready;
    const real = res.ready && !calc && this.store.revealed();
    const rawHas = res.ready && !calc && !real;
    const isPaper = type === 'papel';

    const completeCosts = res.cards
      .map((c) => c.cost?.primary.value ?? null)
      .filter((v): v is NonNullable<typeof v> => v !== null);
    const bestCost =
      completeCosts.length >= 2
        ? completeCosts.reduce((a, b) => (a.lte(b) ? a : b))
        : null;
    const worstCost =
      completeCosts.length >= 2
        ? completeCosts.reduce((a, b) => (a.gte(b) ? a : b))
        : null;

    const n = cards.length;
    const ai0 = Math.max(
      0,
      cards.findIndex((c) => c.id === activeId),
    );

    const items = cards.map((card, idx) => {
      const cardRes = res.cards[idx];
      const complete = rule.isComplete(card);
      const val = cardRes?.cost?.primary.value ?? null;
      const perVal = val ? `R$ ${formatNumber(val, val.lt(1) ? 3 : 2)}` : '';
      const perSuf = val ? meta.suf : '';
      const perText = val ? `${perVal}${perSuf}` : '';

      const win = real && cardRes?.status === 'winner';
      const tie = real && cardRes?.status === 'tie';
      const good = win || tie;
      const showRes = real && complete && val !== null;
      const worse = showRes && !good;
      const active = card.id === (cards[ai0]?.id ?? activeId);

      const diffText =
        cardRes?.diffPct != null ? formatDiffPct(cardRes.diffPct) : '';
      const hpPct =
        showRes && bestCost && val
          ? Math.max(8, Math.round(bestCost.div(val).mul(100).toNumber()))
          : 100;

      const qtyText = isPaper ? card.meters || card.qty : card.qty;
      const status =
        card.priceCents <= 0
          ? 'falta preço'
          : !qtyText.trim()
            ? 'falta quantidade'
            : 'pronto ✓';

      let off = idx - ai0;
      while (off > n / 2) off -= n;
      while (off <= -n / 2) off += n;
      const ang = ((off * (n <= 2 ? 70 : Math.min(72, 360 / n))) * Math.PI) / 180;
      const c = Math.cos(ang);
      const depth = (c + 1) / 2;
      const yy = Math.round(44 * (1 - Math.min(1, (1 - c) / 0.7)));
      const tx = Math.round(Math.sin(ang) * 104);
      const scale = (0.8 + 0.2 * depth).toFixed(3);
      const zIndex = Math.round(depth * 10);
      const opacity = (0.6 + 0.4 * depth).toFixed(2);

      const pillText = calc ? '' : win ? 'Melhor' : good ? 'Empate' : worse ? diffText : '';

      return {
        id: card.id,
        name: productLabel(idx),
        letter: LETTERS[idx] ?? String(idx + 1),
        active,
        win,
        good,
        worse,
        showRes,
        incomplete: !complete,
        perText,
        priceMain: perVal || status,
        priceSuf: perVal ? perSuf : '',
        priceSize: perVal ? 19 : 14,
        priceColor: perVal ? 'var(--ink)' : 'var(--muted)',
        pillText,
        diffText,
        hpPct,
        hpBg: calc || !real ? 'var(--acc)' : good ? 'var(--win)' : showRes ? 'var(--bad)' : 'var(--acc)',
        cardBorder: good ? 'var(--win)' : active ? 'var(--ink)' : 'var(--line)',
        cardBg: good ? 'var(--winBg)' : 'var(--card)',
        cardShadow: good ? 'var(--winSh)' : 'var(--line3)',
        top: `${yy}px`,
        transform: `translateX(${tx}px) scale(${scale})`,
        zIndex,
        opacity,
        removable: canRemoveCard(idx, n),
        removeLabel: `Remover ${productLabel(idx)}`,
      };
    });

    const activeCard = cards[ai0] ?? cards[0];
    const activeLetter = LETTERS[ai0] ?? 'A';
    const priceFmt = activeCard?.priceCents ? formatCentsField(activeCard.priceCents) : '';
    const priceVal = priceFmt ? `R$ ${priceFmt}` : '';
    const qtyVal = isPaper ? activeCard?.meters || activeCard?.qty || '' : activeCard?.qty || '';
    const rollsVal = activeCard?.rolls || '';
    const qtyUnit = isPaper ? 'm' : activeCard?.unit || '';

    const unitBtns = isPaper
      ? [
          {
            label: 'Simples',
            value: '1',
            on: (activeCard?.layers ?? 1) === 1,
          },
          {
            label: 'Dupla',
            value: '2',
            on: (activeCard?.layers ?? 1) === 2,
          },
        ]
      : rule.units.map((u) => ({
          label: u.label,
          value: u.value,
          on: activeCard?.unit === u.value,
        }));

    const winnerIdx = res.cards.findIndex((c) => c.status === 'winner');
    const winnerName = winnerIdx >= 0 ? productLabel(winnerIdx) : '';
    const diffCost = bestCost && worstCost ? worstCost.sub(bestCost) : null;
    const saveKg = diffCost ? `R$ ${formatNumber(diffCost, diffCost.lt(1) ? 3 : 2)}` : '';
    const savePct =
      diffCost && worstCost && worstCost.gt(0)
        ? formatNumber(diffCost.div(worstCost).mul(100), 1)
        : '';

    const incNames = cards
      .map((c, i) => (rule.isComplete(c) ? null : productLabel(i)))
      .filter((x): x is string => x !== null);

    return {
      calc,
      real,
      rawHas,
      mood: (calc ? 'think' : real ? 'win' : 'idle') as CowMood,
      bubbleTitle: calc
        ? 'Hmm, calculando…'
        : real
          ? `${winnerName} compensa mais!`
          : rawHas
            ? 'Tudo pronto!'
            : 'Bora comparar?',
      bubbleText: calc
        ? 'Girando a roleta de preços'
        : real
          ? 'Confira o resultado no cupom'
          : rawHas
            ? 'Toque em Comparar para girar a roleta.'
            : 'Digite o preço e a quantidade de cada produto.',
      items,
      activeCard,
      activeLetter,
      isPaper,
      suffix: meta.suf,
      qtyLabel: meta.qtyLabel,
      unitLabel: isPaper ? 'Folha' : 'Unidade',
      qtyUnit,
      priceVal,
      qtyVal,
      rollsVal,
      priceBd: field === 'price' ? 'var(--ink)' : 'var(--btnSh)',
      qtyBd: field === 'qty' ? 'var(--ink)' : 'var(--btnSh)',
      rollsBd: field === 'rolls' ? 'var(--ink)' : 'var(--btnSh)',
      unitBtns,
      winnerName,
      saveKg,
      savePct,
      confirm: this.store.confirmClear(),
      skipAsk: this.store.skipAsk() && !this.store.confirmClear(),
      skipNames: incNames.join(', '),
      skipWord: incNames.length > 1 ? 'estão' : 'está',
      celebrate: this.store.celebrate() && real && !this.store.confirmClear(),
    };
  });

  constructor() {
    // Carrega o estado salvo (IndexedDB) enquanto a tela mostra o loading.
    void inject(PendingTasks).run(() => this.store.hydrate());

    afterRenderEffect(() => {
      const id = this.store.focusId();
      if (id === null) return;
      document.getElementById('mdv-price')?.focus();
      this.store.focusId.set(null);
    });
  }

  protected onSwipeDown(e: PointerEvent): void {
    this.swipeStartX = e.clientX;
  }

  protected onSwipeUp(e: PointerEvent): void {
    if (this.swipeStartX === null) return;
    const dx = e.clientX - this.swipeStartX;
    this.swipeStartX = null;
    if (Math.abs(dx) < 36) return;
    this.store.cycleActive(dx < 0 ? 1 : -1);
  }

  protected onPriceInput(e: Event): void {
    const active = this.vm().activeCard;
    if (!active) return;
    const input = e.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6);
    const cents = digits ? parseInt(digits, 10) : 0;
    input.value = cents > 0 ? `R$ ${formatCentsField(cents)}` : '';
    this.store.update(active.id, { priceCents: cents });
  }

  protected onQtyInput(e: Event): void {
    const { activeCard, isPaper } = this.vm();
    if (!activeCard) return;
    const input = e.target as HTMLInputElement;
    let q = input.value.replace(/[^\d.,]/g, '').replace('.', ',');
    const c = q.indexOf(',');
    if (c >= 0) q = q.slice(0, c + 1) + q.slice(c + 1).replace(/,/g, '');
    q = q.slice(0, 7);
    input.value = q;
    if (isPaper) {
      this.store.update(activeCard.id, { meters: q, qty: q });
    } else {
      this.store.update(activeCard.id, { qty: q });
    }
  }

  protected onRollsInput(e: Event): void {
    const active = this.vm().activeCard;
    if (!active) return;
    const input = e.target as HTMLInputElement;
    const r = input.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 3);
    input.value = r;
    this.store.update(active.id, { rolls: r });
  }

  protected onPriceKey(e: KeyboardEvent): void {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    document.getElementById('mdv-qty')?.focus();
  }

  protected onQtyKey(e: KeyboardEvent): void {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (this.vm().isPaper) {
      document.getElementById('mdv-rolls')?.focus();
    } else {
      this.compare();
    }
  }

  protected onRollsKey(e: KeyboardEvent): void {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    this.compare();
  }

  protected onFieldFocus(field: ActiveField, e: FocusEvent): void {
    this.store.setField(field);
    const target = e.target as HTMLInputElement;
    setTimeout(() => {
      try {
        target.select();
      } catch {
        /* ignore */
      }
    }, 0);
  }

  protected pickUnitOrLayer(value: string): void {
    const { activeCard, isPaper } = this.vm();
    if (!activeCard) return;
    if (isPaper) {
      this.store.update(activeCard.id, { layers: value === '2' ? 2 : 1 });
    } else {
      this.store.update(activeCard.id, { unit: value });
    }
  }

  protected compare(): void {
    const el = document.activeElement as HTMLElement | null;
    el?.blur?.();
    this.store.tryCalc();
  }
}
