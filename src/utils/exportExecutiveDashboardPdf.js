import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { getAuditCategoryLabel } from './auditCategoryHelpers';

function escapeHtml(text) {
    if (text == null) return '';
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
}

export const exportExecutiveDashboardPdf = async ({
    dashboardData = {},
    saasMetrics = {},
    currencyDetails = {},
    formatCurrency = (v) => v,
    translations = {},
}) => {
    const now = new Date();
    const formattedDate = now.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    const mrrVal = formatCurrency(saasMetrics?.mrr ?? 0, currencyDetails);
    const arrVal = formatCurrency(saasMetrics?.arr ?? 0, currencyDetails);
    const arpuVal = formatCurrency(saasMetrics?.arpu ?? 0, currencyDetails);
    const nrrVal = `${saasMetrics?.nrr ?? 100}%`;
    const churnVal = `${saasMetrics?.churnRate ?? 0}%`;
    const conversionVal = `${saasMetrics?.conversionRate ?? 0}%`;

    const totalRevVal = formatCurrency(dashboardData?.totalPriceSum ?? 0, currencyDetails);
    const totalEarnVal = formatCurrency(dashboardData?.totalSubtotalSum ?? 0, currencyDetails);
    const totalTaxVal = formatCurrency(dashboardData?.totalTaxSum ?? 0, currencyDetails);
    const activeSubsVal = dashboardData?.activeSubscriptionCount ?? 0;
    const totalOwnersVal = dashboardData?.totalOwnerCount ?? 0;

    const topOwners = dashboardData?.topOwners || [];
    const liveActivity = dashboardData?.liveActivityFeed || [];

    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.width = '820px';
    container.style.backgroundColor = '#ffffff';
    container.style.padding = '32px 36px';
    container.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
    container.style.color = '#1e293b';
    container.style.boxSizing = 'border-box';

    container.innerHTML = `
        <div style="border-bottom: 2px solid #10b981; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
                <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #0f172a; letter-spacing: -0.5px;">SavoryOps SaaS</h1>
                <p style="margin: 4px 0 0; font-size: 14px; font-weight: 600; color: #10b981; text-transform: uppercase; letter-spacing: 0.5px;">
                    ${escapeHtml(translations.executivereporttitle)}
                </p>
            </div>
            <div style="text-align: right;">
                <p style="margin: 0; font-size: 11px; color: #94a3b8;">${escapeHtml(translations.generatedon)} ${escapeHtml(formattedDate)}</p>
            </div>
        </div>

        <div style="margin-bottom: 22px;">
            <h2 style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; margin: 0 0 10px; font-weight: 700; border-left: 3px solid #10b981; padding-left: 8px;">
                ${escapeHtml(translations.saasgrowthsection)}
            </h2>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px;">
                    <span style="font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase;">${escapeHtml(translations.mrrlabel)} (${escapeHtml(translations.runrate)})</span>
                    <div style="font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(mrrVal)}</div>
                    <span style="font-size: 10px; color: #10b981;">${escapeHtml(translations.arrlabel)}: ${escapeHtml(arrVal)}</span>
                </div>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px;">
                    <span style="font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase;">${escapeHtml(translations.arpulabel)} (${escapeHtml(translations.peraccount)})</span>
                    <div style="font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(arpuVal)}</div>
                    <span style="font-size: 10px; color: #64748b;">${escapeHtml(translations.activeaccounts)} ${saasMetrics?.activePayingOwnerCount || 0}</span>
                </div>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px;">
                    <span style="font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase;">${escapeHtml(translations.nrr)}</span>
                    <div style="font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(nrrVal)}</div>
                    <span style="font-size: 10px; color: ${saasMetrics?.nrr >= 100 ? '#10b981' : '#f59e0b'};">${escapeHtml(saasMetrics?.nrr >= 100 ? translations.expansionphase : translations.contraction)}</span>
                </div>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px;">
                    <span style="font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase;">${escapeHtml(translations.churnrate)}</span>
                    <div style="font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(churnVal)}</div>
                    <span style="font-size: 10px; color: #ef4444;">${saasMetrics?.cancelledSubscriptionCount || 0} ${escapeHtml(translations.cancellations)}</span>
                </div>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px;">
                    <span style="font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase;">${escapeHtml(translations.conversionrate)}</span>
                    <div style="font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(conversionVal)}</div>
                    <span style="font-size: 10px; color: #ec4899;">${escapeHtml(translations.funnel)}: ${saasMetrics?.convertedOwnersCount || 0}/${saasMetrics?.totalOwnersCount || 0}</span>
                </div>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px;">
                    <span style="font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase;">${escapeHtml(translations.activesubscriptions)}</span>
                    <div style="font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(String(activeSubsVal))}</div>
                    <span style="font-size: 10px; color: #64748b;">${escapeHtml(translations.totalowners)} ${escapeHtml(String(totalOwnersVal))}</span>
                </div>
            </div>
        </div>

        <div style="margin-bottom: 22px;">
            <h2 style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; margin: 0 0 10px; font-weight: 700; border-left: 3px solid #3b82f6; padding-left: 8px;">
                ${escapeHtml(translations.financialrealizationsection)}
            </h2>
            <table style="width: 100%; border-collapse: collapse; font-size: 12px; border: 1px solid #e2e8f0;">
                <thead>
                    <tr style="background: #f1f5f9; color: #334155; text-align: left;">
                        <th style="padding: 8px 12px; border-bottom: 1px solid #cbd5e1;">${escapeHtml(translations.metric)}</th>
                        <th style="padding: 8px 12px; border-bottom: 1px solid #cbd5e1; text-align: right;">${escapeHtml(translations.amountcount)}</th>
                        <th style="padding: 8px 12px; border-bottom: 1px solid #cbd5e1;">${escapeHtml(translations.Description)}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${escapeHtml(translations.grossplatformrevenue)}</td>
                        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700; color: #10b981;">${escapeHtml(totalRevVal)}</td>
                        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; color: #64748b;">${escapeHtml(translations.grossrevenuedesc)}</td>
                    </tr>
                    <tr style="background: #fafafa;">
                        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${escapeHtml(translations.netplatformearnings)}</td>
                        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700; color: #0284c7;">${escapeHtml(totalEarnVal)}</td>
                        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; color: #64748b;">${escapeHtml(translations.netearningsdesc)}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${escapeHtml(translations.totaltaxcollected)}</td>
                        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700; color: #d97706;">${escapeHtml(totalTaxVal)}</td>
                        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; color: #64748b;">${escapeHtml(translations.totaltaxcollecteddesc)}</td>
                    </tr>
                </tbody>
            </table>
        </div>

        ${topOwners.length > 0 ? `
        <div style="margin-bottom: 22px;">
            <h2 style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; margin: 0 0 10px; font-weight: 700; border-left: 3px solid #8b5cf6; padding-left: 8px;">
                ${escapeHtml(translations.topownerssection)}
            </h2>
            <table style="width: 100%; border-collapse: collapse; font-size: 11px; border: 1px solid #e2e8f0;">
                <thead>
                    <tr style="background: #f1f5f9; color: #334155; text-align: left;">
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${escapeHtml(translations.ownertenant)}</th>
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${escapeHtml(translations.Email)}</th>
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${escapeHtml(translations.activeplan)}</th>
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1; text-align: center;">${escapeHtml(translations.Branches)}</th>
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1; text-align: right;">${escapeHtml(translations.totalspent)}</th>
                    </tr>
                </thead>
                <tbody>
                    ${topOwners.map((r, i) => `
                        <tr style="background: ${i % 2 === 1 ? '#fafafa' : '#ffffff'};">
                            <td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #0f172a;">${escapeHtml(r.ownerName)}</td>
                            <td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0; color: #64748b;">${escapeHtml(r.email)}</td>
                            <td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0;">
                                <span style="background: #e0f2fe; color: #0369a1; padding: 2px 6px; border-radius: 4px; font-weight: 600;">${escapeHtml(r.planName)}</span>
                            </td>
                            <td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0; text-align: center;">${r.branchCount || 0}</td>
                            <td style="padding: 6px 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700; color: #10b981;">${escapeHtml(formatCurrency(r.totalSpent, currencyDetails))}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        ` : ''}

        ${liveActivity.length > 0 ? `
        <div style="margin-bottom: 22px;">
            <h2 style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; margin: 0 0 10px; font-weight: 700; border-left: 3px solid #0284c7; padding-left: 8px;">
                ${escapeHtml(translations.recentauditsection)}
            </h2>
            <table style="width: 100%; border-collapse: collapse; font-size: 10.5px; border: 1px solid #e2e8f0;">
                <thead>
                    <tr style="background: #f1f5f9; color: #334155; text-align: left;">
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1; width: 140px;">${escapeHtml(translations.timestamp)}</th>
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${escapeHtml(translations.action)}</th>
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${escapeHtml(translations.Category)}</th>
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${escapeHtml(translations.PerformedBy)}</th>
                        <th style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${escapeHtml(translations.target)}</th>
                    </tr>
                </thead>
                <tbody>
                    ${liveActivity.slice(0, 5).map((log, i) => `
                        <tr style="background: ${i % 2 === 1 ? '#fafafa' : '#ffffff'};">
                            <td style="padding: 5px 10px; border-bottom: 1px solid #e2e8f0; color: #64748b;">${escapeHtml(log.createdAtFormatted || '-')}</td>
                            <td style="padding: 5px 10px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #0f172a;">${escapeHtml(log.action)}</td>
                            <td style="padding: 5px 10px; border-bottom: 1px solid #e2e8f0; color: #475569;">${escapeHtml(getAuditCategoryLabel(log.category, translations))}</td>
                            <td style="padding: 5px 10px; border-bottom: 1px solid #e2e8f0; color: #64748b;">${escapeHtml(log.performedBy)}</td>
                            <td style="padding: 5px 10px; border-bottom: 1px solid #e2e8f0; color: #64748b;">${escapeHtml(log.targetResource)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        ` : ''}

        <div style="border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 24px; display: flex; justify-content: space-between; font-size: 10px; color: #94a3b8;">
            <span>${escapeHtml(translations.confidentialfooter)}</span>
            <span>${escapeHtml(translations.Page)} 1 ${escapeHtml(translations.of)} 1</span>
        </div>
    `;

    document.body.appendChild(container);

    try {
        const canvas = await html2canvas(container, {
            scale: 2,
            useCORS: true,
            logging: false,
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`SavoryOps_Executive_Summary_${now.toISOString().slice(0, 10)}.pdf`);
    } finally {
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    }
};