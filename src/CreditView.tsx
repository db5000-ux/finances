import { useMemo, useState } from 'react'
import { Check, CircleHelp, RotateCcw, ShieldCheck } from 'lucide-react'
import { annuityPayment, calculateFreedomPlan, calculateMonthlyPrepaymentPlan, type CalculatorInput } from './calculator'
import { NumericField } from './fields'
import { CURRENCY_LABEL, formatMoney, pluralYears } from './format'

const DEFAULTS: CalculatorInput = {
  principal: 900_000,
  annualRate: 20,
  termMonths: 12,
  monthlyOwnerContribution: 20_000,
  reinvestSavingsPercent: 0,
  maxYears: 10,
}

export function CreditView() {
  const [input, setInput] = useState(DEFAULTS)
  const [showMethod, setShowMethod] = useState(false)
  const [showAlternative, setShowAlternative] = useState(false)
  const result = useMemo(() => calculateMonthlyPrepaymentPlan(input), [input])
  const alternative = useMemo(() => calculateFreedomPlan({ ...input, reinvestSavingsPercent: 45, maxYears: 10 }), [input])
  const regularPayment = useMemo(
    () => annuityPayment(Math.max(0, input.principal), Math.max(0, input.annualRate), Math.max(1, Math.round(input.termMonths))),
    [input],
  )
  const baselineInterest = Math.max(0, regularPayment * Math.max(1, Math.round(input.termMonths)) - Math.max(0, input.principal))
  const interestSaved = Math.max(0, baselineInterest - result.totalInterest)

  const update = (key: keyof CalculatorInput, value: number) => {
    setInput((current) => ({ ...current, [key]: Number.isFinite(value) ? value : 0 }))
  }

  return (
    <>
      <section className="hero" id="top">
        <div>
          <p className="eyebrow">КАЛЬКУЛЯТОР ДОСРОЧНОГО ПОГАШЕНИЯ</p>
          <h1>Когда кредит будет выплачен полностью?</h1>
        </div>
        <p className="hero-copy">
          Каждый месяц собственник добавляет свой взнос к обязательному платежу. Вся сумма уходит коммерческому банку до полного закрытия долга.
        </p>
      </section>

      <section className="workspace" aria-label="Калькулятор досрочного погашения кредита">
        <aside className="controls">
          <div className="section-heading"><span>01</span><div><h2>Исходные данные</h2><p>Можно менять все значения</p></div></div>
          <div className="fields">
            <NumericField label="Сумма кредита" value={input.principal} suffix={CURRENCY_LABEL} step={10_000} onChange={(value) => update('principal', value)} />
            <NumericField label="Ставка банка" value={input.annualRate} suffix="% годовых" step={0.1} max={100} onChange={(value) => update('annualRate', value)} />
            <NumericField label="Первоначальный срок" value={input.termMonths} suffix="месяцев" max={360} onChange={(value) => update('termMonths', value)} />
            <NumericField label="Доплата собственника банку" value={input.monthlyOwnerContribution} suffix={`${CURRENCY_LABEL} / месяц`} step={1_000} hint="Полностью направляется на досрочное погашение тела кредита" onChange={(value) => update('monthlyOwnerContribution', value)} />
          </div>
          <button className="reset" type="button" onClick={() => setInput(DEFAULTS)}><RotateCcw size={16} aria-hidden="true" />Вернуть исходный пример</button>
        </aside>

        <div className="results" aria-live="polite">
          <div className="result-lead">
            <div><p className="result-label">Полное погашение кредита</p><p className="result-number">{result.payoffMonth ? `${result.payoffMonth}-й месяц` : 'не погашен'}</p></div>
            <div className="seal" aria-hidden="true"><Check size={28} /></div>
          </div>
          <div className="metric-row">
            <div><span>Платёж по графику</span><strong>{formatMoney(regularPayment)}</strong><small>без досрочного взноса</small></div>
            <div><span>Обычный платёж + доплата</span><strong>{formatMoney(regularPayment + Math.max(0, input.monthlyOwnerContribution))}</strong><small>ежемесячно до последнего платежа</small></div>
            <div><span>Фактически выплачено банку</span><strong>{formatMoney(result.totalPaidToBank)}</strong><small>тело кредита и проценты</small></div>
          </div>
          <div className="savings-summary">
            <div className="savings-primary"><span>Экономия на процентах</span><strong>{formatMoney(interestSaved)}</strong><small>по сравнению с выплатой кредита без ежемесячной доплаты</small></div>
            <div className="savings-secondary">
              <div><span>Проценты банку</span><strong>{formatMoney(result.totalInterest)}</strong></div>
              <div><span>Срок сокращён на</span><strong>{Math.max(0, Math.round(input.termMonths) - (result.payoffMonth ?? Math.round(input.termMonths)))} мес.</strong></div>
            </div>
            <p className="savings-explainer">После полного погашения расчёт сразу заканчивается: таблица содержит только платежи коммерческому банку.</p>
          </div>

          <div className="independence">
            <div className="section-heading compact"><span>02</span><div><h2>Как убывает долг</h2><p>Остаток после каждого платежа коммерческому банку</p></div></div>
            <div className="timeline">
              {result.schedule.map((row) => {
                const paidPercent = input.principal > 0 ? Math.min(100, (input.principal - row.debtEnd) / input.principal * 100) : 100
                return <div className="timeline-row" key={row.month}>
                  <div className="year-label"><strong>Месяц {row.month}</strong><span>{row.debtEnd === 0 ? 'Погашен' : formatMoney(row.debtEnd)}</span></div>
                  <div className="capital-bar" aria-label={`Месяц ${row.month}: погашено ${Math.round(paidPercent)} процентов`}>
                    <span className="owner" style={{ width: `${paidPercent}%` }} /><span className="external" style={{ width: `${100 - paidPercent}%` }} />
                    {paidPercent > 15 && <b style={{ left: `${paidPercent / 2}%` }}>{Math.round(paidPercent)}%</b>}
                  </div>
                </div>
              })}
            </div>
            <div className="legend"><span><i className="dot external-dot" />Остаток долга</span><span><i className="dot owner-dot" />Погашено банку</span></div>
          </div>
        </div>
      </section>

      <section className="schedule-section">
        <div className="section-heading"><span>03</span><div><h2>Помесячный расчёт</h2><p>Только реальные выплаты коммерческому банку — до нулевого остатка</p></div></div>
        <p className="scenario-warning">В первом месяце долг уменьшается не на 20 000 {CURRENCY_LABEL}, а на всю погашенную часть тела кредита. Из платежа 103 371 {CURRENCY_LABEL} сначала начисляются проценты, всё остальное уменьшает основной долг.</p>
        <div className="table-wrap"><table>
          <thead><tr><th>Месяц</th><th>Долг в начале</th><th>Проценты</th><th>Платёж по графику</th><th>Доплата собственника</th><th>Всего банку</th><th>Погашено тела</th><th>Долг в конце</th></tr></thead>
          <tbody>{result.schedule.map((row) => <tr key={row.month}>
            <td data-label="Месяц"><strong>{row.month}</strong></td><td data-label="Долг в начале">{formatMoney(row.debtStart)}</td><td data-label="Проценты">{formatMoney(row.interest)}</td><td data-label="По графику">{formatMoney(row.scheduledPayment)}</td><td data-label="Доплата">{formatMoney(row.ownerExtraPayment)}</td><td data-label="Всего банку">{formatMoney(row.paidToBank)}</td><td data-label="Погашено тела">{formatMoney(row.paidToBank - row.interest)}</td><td data-label="Долг в конце" className={row.debtEnd === 0 ? 'success-cell' : ''}>{row.debtEnd === 0 ? 'Погашен' : formatMoney(row.debtEnd)}</td>
          </tr>)}</tbody>
        </table></div>

        <div className="monthly-details">
          <button className="method-toggle monthly-toggle" type="button" aria-expanded={showAlternative} onClick={() => setShowAlternative((value) => !value)}>
            {showAlternative ? 'Скрыть альтернативный подход' : 'Сравнить с накоплением в «банке собственника»'}
          </button>
          {showAlternative && <div className="monthly-content">
            <div className="monthly-explanation">
              <h3>Альтернатива: не гасить кредит досрочно</h3>
              <p>В этой методике ежемесячные 20 000 {CURRENCY_LABEL} не перечисляются коммерческому банку. Они остаются в обороте компании как деньги собственника, а внешний кредит уменьшается только при ежегодном переоформлении. Это сравнение, а не часть основного расчёта.</p>
            </div>
            <div className="comparison-cards">
              <article><span>Досрочное погашение — основной вариант</span><strong>{result.payoffMonth}-й месяц</strong><small>каждый дополнительный взнос сразу уменьшает долг банку</small></article>
              <article><span>«Банк собственника»</span><strong>{alternative.yearsToFreedom ? `${alternative.yearsToFreedom} ${pluralYears(alternative.yearsToFreedom)}` : 'более 10 лет'}</strong><small>внешний кредит замещается при ежегодном обновлении</small></article>
              <article><span>На конец второго года</span><strong>{formatMoney(alternative.schedule[1]?.ownerCapital ?? 0)}</strong><small>уже вложено в оборот; это не свободные деньги на счёте</small></article>
            </div>
            <div className="alternative-verdict">
              <h3>Почему этот вариант может быть нежелателен</h3>
              <p>Коммерческий банк дольше получает проценты, внешний долг сохраняется несколько лет, а сумма «банка собственника» существует внутри оборота и не является доступным денежным остатком. Преимущество только одно: компания не вынимает эти деньги из оборота ради досрочного погашения.</p>
            </div>
          </div>}
        </div>
      </section>

      <section className="audit">
        <div className="section-heading"><span>04</span><div><h2>Условие расчёта</h2><p>Какой вариант досрочного погашения заложен</p></div></div>
        <div className="audit-grid">
          <div className="audit-result"><ShieldCheck size={24} aria-hidden="true" /><p><strong>Выбран режим «сокращение срока».</strong> Платёж по графику сохраняется, а доплата собственника каждый месяц дополнительно уменьшает тело кредита.</p></div>
          <div className="audit-result"><CircleHelp size={22} aria-hidden="true" /><p>Если банк вместо срока уменьшает обязательный платёж, кредит закончится позже. Фактический порядок досрочного погашения необходимо сверить с кредитным договором.</p></div>
        </div>
        <button className="method-toggle" type="button" aria-expanded={showMethod} onClick={() => setShowMethod((value) => !value)}>{showMethod ? 'Скрыть формулу' : 'Как считается каждый месяц'}</button>
        {showMethod && <div className="method">
          <p><strong>1.</strong> На остаток долга начисляются проценты за месяц.</p><p><strong>2.</strong> Компания вносит платёж по графику и дополнительный взнос собственника.</p><p><strong>3.</strong> Проценты вычитаются из общей выплаты; оставшаяся сумма уменьшает тело кредита.</p><p><strong>4.</strong> В последнем месяце платёж автоматически ограничивается точной суммой долга с процентами.</p><p><strong>5.</strong> После нулевого остатка никакие дальнейшие денежные потоки не рассчитываются.</p>
        </div>}
      </section>
    </>
  )
}
