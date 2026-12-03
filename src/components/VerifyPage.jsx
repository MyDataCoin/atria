import { useEffect, useState } from 'react'
import { apiFetch } from '../lib/api.js'

// Код из адреса /verify/<код> — его несёт QR-код на свидетельстве о владении.
export function verifyCodeFor(pathname) {
  const m = /^\/verify\/([A-Za-z0-9]{6,64})\/?$/.exec(pathname)
  return m ? m[1] : null
}

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'
const fmtNum = (n, digits = 0) =>
  Number(n).toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })

// Публичная проверка свидетельства о владении: кто угодно, у кого в руках бумага (банк, нотариус,
// покупатель), сканирует QR-код и видит, что говорит реестр ATRIA сейчас.
export default function VerifyPage({ code }) {
  const [state, setState] = useState({ status: 'loading' })

  useEffect(() => {
    document.title = 'Проверка свидетельства — ATRIA'
    apiFetch(`/ownership-certificates/verify/${encodeURIComponent(code)}`)
      .then((data) => setState({ status: 'found', data }))
      .catch((err) => setState({ status: err?.status === 404 || err?.status === 400 ? 'missing' : 'error' }))
  }, [code])

  const d = state.data
  const row = (label, value) => (
    <tr>
      <td style={{ padding: '0.7rem 0', color: 'rgba(20,21,24,.55)', width: '42%', borderBottom: '1px solid var(--line-soft)' }}>{label}</td>
      <td style={{ padding: '0.7rem 0', borderBottom: '1px solid var(--line-soft)' }}>{value}</td>
    </tr>
  )

  return (
    <main className="docpage">
      <div className="container docpage-inner" style={{ maxWidth: 760 }}>
        <a href="/" className="docpage-back tlink">← На главную</a>
        <span className="lic-badge mono">Проверка подлинности</span>
        <h1 className="lic-title display docpage-title">Свидетельство о владении</h1>

        {state.status === 'loading' && <p className="lic-body">Проверяем код {code}…</p>}

        {state.status === 'missing' && (
          <div style={{ border: '2px solid #b91c1c', color: '#b91c1c', padding: '1rem 1.25rem', borderRadius: 8 }}>
            <b>Свидетельство с кодом {code} не найдено.</b> Проверьте код на документе. Если он введён
            верно, документ не выдавался платформой ATRIA.
          </div>
        )}

        {state.status === 'error' && (
          <p className="lic-body">Не удалось связаться с сервером. Обновите страницу через минуту.</p>
        )}

        {state.status === 'found' && (
          <>
            <div
              style={{
                border: `2px solid ${d.isValid ? '#047857' : '#b91c1c'}`,
                color: d.isValid ? '#047857' : '#b91c1c',
                background: d.isValid ? '#ecfdf5' : '#fef2f2',
                padding: '1rem 1.25rem',
                borderRadius: 8,
                marginBottom: '1.5rem',
              }}
            >
              {d.isValid ? (
                <><b>✓ Свидетельство действительно.</b> Доли числятся за владельцем в реестре ATRIA на сегодня.</>
              ) : (
                <><b>✕ Свидетельство недействительно.</b> Владение по нему прекращено {fmtDate(d.endedAtUtc)}.</>
              )}
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '1rem' }}>
              <tbody>
                {row('Номер', <span className="mono">{d.number}</span>)}
                {row('Выдано', fmtDate(d.issuedAtUtc))}
                {row('Владелец', <b>{d.holderName}</b>)}
                {row('Объект', d.propertyName)}
                {d.propertyAddress && row('Адрес', d.propertyAddress)}
                {row('Количество долей', `${fmtNum(d.shares)} из ${fmtNum(d.totalShares)}`)}
                {row('Доля в объекте', `${Number(d.sharePercent).toLocaleString('ru-RU', { maximumFractionDigits: 4 })} %`)}
                {row('Сумма приобретения', `${fmtNum(d.amount, 2)} ${d.currency}`)}
                {row('Дата приобретения', fmtDate(d.acquiredAtUtc))}
                {d.transactionHash &&
                  row(
                    'Запись в блокчейне',
                    d.transactionUrl ? (
                      <a className="tlink" href={d.transactionUrl} target="_blank" rel="noopener noreferrer">
                        открыть в BscScan
                      </a>
                    ) : (
                      <span className="mono" style={{ wordBreak: 'break-all' }}>{d.transactionHash}</span>
                    )
                  )}
              </tbody>
            </table>

            <p className="lic-body" style={{ marginTop: '1.5rem', fontSize: '0.9rem', opacity: 0.7 }}>
              Сведения взяты из реестра владельцев долей ATRIA в момент открытия этой страницы. Сверьте
              имя владельца с документом, удостоверяющим личность. Свидетельство не является документом
              о государственной регистрации прав на недвижимое имущество.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
