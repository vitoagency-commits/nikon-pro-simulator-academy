import { jsPDF } from "jspdf";
import "jspdf-autotable";

export const generateManualPDF = () => {
  const doc = new jsPDF();
  const yellow = [234, 179, 8]; // Nikon Yellow
  const dark = [20, 20, 20];

  // Title Page
  doc.setFillColor(dark[0], dark[1], dark[2]);
  doc.rect(0, 0, 210, 297, 'F');
  
  doc.setTextColor(yellow[0], yellow[1], yellow[2]);
  doc.setFontSize(30);
  doc.setFont("helvetica", "bold");
  doc.text("NIKON PRO SIMULATOR", 105, 100, { align: "center" });
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text("ACADEMY", 105, 115, { align: "center" });
  
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text("Manuale Utente Ufficiale", 105, 140, { align: "center" });
  doc.text("Versione 2.0 - 2026", 105, 147, { align: "center" });

  // New Page: Introduction
  doc.addPage();
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("1. Introduzione", 20, 30);
  
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  const intro = "Benvenuto nella Nikon Pro Simulator Academy. Questa piattaforma è stata progettata per offrire un'esperienza di simulazione fotografica di altissimo livello, permettendo ad amatori e professionisti di affinare le proprie abilità tecniche senza la necessità di attrezzatura fisica immediata.";
  doc.text(doc.splitTextToSize(intro, 170), 20, 45);

  // Section 2: Exposure Triangle
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("2. Il Triangolo dell'Esposizione", 20, 75);
  
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Apertura (f/):", 20, 85);
  doc.setFont("helvetica", "normal");
  doc.text("Controlla la quantità di luce che attraversa l'obiettivo e la profondità di campo (sfocato).", 20, 90);
  
  doc.setFont("helvetica", "bold");
  doc.text("Otturatore (Shutter):", 20, 100);
  doc.setFont("helvetica", "normal");
  doc.text("Determina per quanto tempo il sensore è esposto alla luce. Gestisce il movimento (congelato o mosso).", 20, 105);
  
  doc.setFont("helvetica", "bold");
  doc.text("ISO:", 20, 115);
  doc.setFont("helvetica", "normal");
  doc.text("Regola la sensibilità del sensore. Valori alti permettono scatti al buio ma introducono rumore digitale.", 20, 120);

  // Section 3: Advanced Features
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("3. Funzionalità Avanzate", 20, 140);
  
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  const features = [
    ["Istogramma Live", "Visualizza in tempo reale la distribuzione dei toni per evitare alte luci bruciate o ombre chiuse."],
    ["Simulazione DOF", "Algoritmo avanzato che calcola lo sfocato basandosi su focale, apertura e distanza del soggetto."],
    ["Vignettatura", "Effetto ottico realistico che scurisce gli angoli con diaframmi molto aperti."],
    ["Pro Frame", "Cornice professionale con dati EXIF integrati per l'esportazione delle tue opere."]
  ];
  
  (doc as any).autoTable({
    startY: 150,
    head: [['Funzione', 'Descrizione']],
    body: features,
    headStyles: { fillColor: yellow },
    theme: 'striped'
  });

  // Section 4: AI & Masterclass
  const finalY = (doc as any).lastAutoTable.finalY || 150;
  
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("4. Controlli della Fotocamera", 20, finalY + 20);
  
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  const controls = [
    ["Ghiera Principale", "Regola l'apertura o il tempo di otturatore in base alla modalità."],
    ["Tasto i-Menu", "Accesso rapido a WB, ISO, Area AF e Picture Control."],
    ["Viewfinder", "Simulazione ottica con griglia, istogramma e punti di messa a fuoco."],
    ["Top LCD", "Display di stato per monitorare i parametri senza guardare il mirino."]
  ];

  (doc as any).autoTable({
    startY: finalY + 30,
    body: controls,
    theme: 'grid',
    styles: { fontSize: 10 }
  });

  const finalY2 = (doc as any).lastAutoTable.finalY || (finalY + 60);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("5. Nikon Academy & AI", 20, finalY2 + 20);
  
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  const aiText = "La sezione Masterclass offre lezioni teoriche e sfide pratiche. Grazie all'integrazione con l'IA Gemini, puoi caricare foto di scenari reali per ricevere consigli immediati sui settaggi Nikon da utilizzare.";
  doc.text(doc.splitTextToSize(aiText, 170), 20, finalY2 + 30);

  // Footer on all pages (simplified for this example)
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`Nikon Pro Simulator Academy - Pagina ${i} di ${pageCount}`, 105, 285, { align: "center" });
  }

  doc.save("Manuale_Nikon_Pro_Simulator.pdf");
};
