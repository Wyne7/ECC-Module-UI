/**
 * Ported from MandatoryClinicalData/index.html — logic lives here until refactored to Angular patterns.
 * Do not edit MandatoryClinicalData/index.html for Angular; change this file or the template/CSS instead.
 */
// @ts-nocheck
export function initMandatoryClinicalForm(): void {

      const form = document.getElementById("mandatoryClinicalForm");
      if (!form) return;
      const btnPrev = document.getElementById("btnPrev");
      const btnNext = document.getElementById("btnNext");
      const finalStepActions = document.getElementById("finalStepActions");
      const clinicalReportWrap = document.getElementById("clinicalReportWrap");
      const clinicalReport = document.getElementById("clinicalReport");
      const outputJson = document.getElementById("outputJson");

      const TOTAL_STEPS = 11;
      var currentStep = 1;
      var imagingSelectedFiles = [];
      var userEditedAutoBoundFields = {
        respiratoryDistress: false,
        dhfFeverSymptom: false,
        pkgEcc001CoughPresent: false,
        pkgEcc001TemperatureC: false,
        pkgEcc001RespiratoryRate: false,
        pkgEcc001Spo2: false,
        pkgEcc002IsDiarrhoea: false,
        pkgEcc002IsAbdominalPain: false,
        pkgEcc002MentalStatus: false
      };

      function radioValue(name) {
        const el = form.querySelector('input[name="' + name + '"]:checked');
        return el ? el.value : null;
      }

      function radioYes(name) {
        return radioValue(name) === "yes";
      }

      function numOrNull(id) {
        const el = document.getElementById(id);
        if (!el || el.value === "") return null;
        const n = Number(el.value);
        return Number.isFinite(n) ? n : null;
      }

      function valueOrEmpty(id) {
        const el = document.getElementById(id);
        return el && typeof el.value !== "undefined" ? String(el.value) : "";
      }

      function fileMeta(input) {
        if (!input || !input.files || !input.files.length) return null;
        const f = input.files[0];
        return { name: f.name, size: f.size, type: f.type || null };
      }

      function applyImagingFilesToInput(limitCount) {
        const input = document.getElementById("imagingFile");
        if (!input || typeof DataTransfer === "undefined") return;
        const dt = new DataTransfer();
        imagingSelectedFiles.slice(0, limitCount).forEach(function (file) {
          dt.items.add(file);
        });
        imagingSelectedFiles = imagingSelectedFiles.slice(0, limitCount);
        input.files = dt.files;
      }

      /** @returns {null | { totalDays: number, ageYears: number, ageMonths: number, ageDays: number, totalMonths: number, classification: string, eccEligible: boolean, display: string }} */
      function computeAgeFromDob() {
        const dobStr = document.getElementById("dateOfBirth").value;
        if (!dobStr) return null;
        const dob = new Date(dobStr + "T12:00:00");
        const now = new Date();
        const totalDaysRaw = Math.floor((now - dob) / 86400000);
        if (totalDaysRaw < 0) {
          return {
            totalDays: totalDaysRaw,
            ageYears: 0,
            ageMonths: 0,
            ageDays: 0,
            totalMonths: 0,
            classification: "invalid",
            eccEligible: false,
            display: "Date of birth cannot be in the future."
          };
        }
        const totalDays = totalDaysRaw;
        let years = now.getFullYear() - dob.getFullYear();
        let months = now.getMonth() - dob.getMonth();
        let days = now.getDate() - dob.getDate();
        if (days < 0) {
          months--;
          const daysInPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
          days += daysInPrevMonth;
        }
        if (months < 0) {
          years--;
          months += 12;
        }
        const totalMonths = years * 12 + months;

        let classification;
        if (totalDays < 28) classification = "neonate";
        else if (years < 1) classification = "infant";
        else if (years >= 1 && years <= 5) classification = "child";
        else classification = "ineligible_age";

        const eccEligible = years <= 5;

        const yLabel = years === 1 ? "year" : "years";
        const mLabel = months === 1 ? "month" : "months";
        const dLabel = days === 1 ? "day" : "days";
        const band =
          classification === "neonate"
            ? "Neonate (<28 days)"
            : classification === "infant"
              ? "Infant (<1 year)"
              : classification === "child"
                ? "Child (1–5 years)"
                : "Not eligible for ECC (>5 years)";
        const display =
          years +
          " " +
          yLabel +
          ", " +
          months +
          " " +
          mLabel +
          ", " +
          days +
          " " +
          dLabel +
          " — " +
          band;

        return {
          totalDays,
          ageYears: years,
          ageMonths: months,
          ageDays: days,
          totalMonths,
          classification,
          eccEligible,
          display
        };
      }

      function hrNormalRange(age) {
        if (!age) return { min: 100, max: 160, label: "0–<12 mo: 100–160" };
        if (age.ageYears < 1 || age.totalMonths < 12) return { min: 100, max: 160, label: "Newborn–<1 y: 100–160 bpm" };
        if (age.ageYears >= 1 && age.ageYears <= 5) return { min: 95, max: 140, label: "1–5 y: 95–140 bpm" };
        return { min: 60, max: 100, label: "Reference (adult range shown)" };
      }

      function rrFastBreathingThreshold(age) {
        if (!age) return { threshold: 40, label: "Enter DOB for age-specific threshold" };
        const m = age.totalMonths;
        if (m < 2) return { threshold: 60, label: "<2 mo: fast if ≥60/min" };
        if (m < 12) return { threshold: 50, label: "2–11 mo: fast if ≥50/min" };
        if (m < 60) return { threshold: 40, label: "12 mo–5 y: fast if ≥40/min" };
        return { threshold: null, label: "Age >5 y (threshold N/A for ECC)" };
      }

      function setHint(el, html) {
        if (!el) return;
        el.innerHTML = html;
      }

      function setHidden(el, hidden) {
        if (!el) return;
        el.classList.toggle("is-hidden", hidden);
        el.setAttribute("aria-hidden", hidden ? "true" : "false");
      }

      function computeEligiblePackages() {
        const age = computeAgeFromDob();
        const ageForVitals = age && age.classification !== "invalid" ? age : null;
        const eccAgeOk = age && age.eccEligible;
        const neonate = age && age.classification !== "invalid" && age.totalDays < 28;
        const child1to5 = age && age.ageYears >= 1 && age.ageYears <= 5;

        const cough = radioYes("cough");
        const rr = numOrNull("respiratoryRate");
        const rrTh = rrFastBreathingThreshold(ageForVitals);
        const fastBreathing =
          rr !== null &&
          rrTh.threshold !== null &&
          ageForVitals &&
          ageForVitals.eccEligible &&
          rr >= rrTh.threshold;
        const spo2 = numOrNull("spo2RoomAir");
        const hypoxia = spo2 !== null && spo2 < 92;
        const diffBreath = radioYes("difficultyBreathing");
        const ecc001Ok = eccAgeOk && ((cough && fastBreathing) || hypoxia || diffBreath);

        const diarrhoea = radioYes("diarrhoea");
        const vomiting = radioYes("vomiting");
        const hydration = document.getElementById("hydrationStatus").value || "";
        const dehydrationSomeOrSevere =
          hydration === "some_dehydration" || hydration === "severe_dehydration";
        const ecc002Ok = eccAgeOk && (diarrhoea || vomiting) && dehydrationSomeOrSevere;

        const jaundiceNeonatal = radioYes("neonatalJaundice");
        const ecc003Ok = eccAgeOk && neonate && jaundiceNeonatal;

        const t = numOrNull("tempC");
        const fever = t !== null && t > 37.5;
        const dhfFeverSymp = radioYes("dhfFeverSymptom");
        const feverAny = fever || dhfFeverSymp;
        const avpu = document.getElementById("avpu").value;
        const avpuDanger = avpu === "V" || avpu === "P" || avpu === "U";
        const ecc004Danger =
          radioYes("respiratoryDistress") ||
          radioYes("signsOfShock") ||
          radioYes("activeBleeding") ||
          radioYes("convulsions") ||
          radioYes("feedingDifficulty") ||
          hypoxia ||
          avpuDanger;
        const ecc004Ok = eccAgeOk && neonate && feverAny && ecc004Danger;

        const bw = numOrNull("birthWeightKg");
        const ga = numOrNull("gestationalAgeWeeks");
        const lowBw = bw !== null && bw < 2.5;
        const preterm = ga !== null && ga < 37;
        const ecc005Ok = eccAgeOk && neonate && (lowBw || preterm);

        const resusc = radioYes("needResuscitation");
        const ecc006Ok = eccAgeOk && neonate && resusc;

        const hess = document.getElementById("hessTest").value;
        const mucosalBleeding = radioYes("mucosalBleeding");
        const ecc007Ok = eccAgeOk && ((feverAny && mucosalBleeding) || hess === "positive");

        const seizure = radioYes("seizure");
        const neuroDef = radioYes("neurologicalDeficit");
        const ecc008Ok = eccAgeOk && feverAny && (seizure || neuroDef);

        const ecc009Ok = eccAgeOk && child1to5 && feverAny && seizure;

        const trauma = radioYes("historyOfInjury");
        const ecc010Ok = eccAgeOk && trauma;
        const ecc011Ok = eccAgeOk && trauma;

        const inpatient = document.getElementById("serviceType").value === "inpatient";
        const adm = document.getElementById("admissionOrOpdDate").value;
        const dis = document.getElementById("dischargeDate").value;
        let losDays = null;
        if (adm && dis) {
          const a = new Date(adm + "T12:00:00");
          const d = new Date(dis + "T12:00:00");
          losDays = Math.max(0, Math.round((d - a) / 86400000));
        }
        const isICU = radioYes("isICU");
        const add004Ok = ecc005Ok && isICU && inpatient && losDays !== null && losDays >= 10;

        const bloodTransfusion = radioYes("isBloodTransfusion");
        const add005Ok = bloodTransfusion;

        const add007Ok = eccAgeOk && neonate;

        const out = [];
        function push(code, name, manual, ok, reason) {
          if (ok) out.push({ code: code, name: name, manual: manual, reason: reason });
        }
        push(
          "ECC001",
          "Management of severe pneumonia / ARI",
          false,
          ecc001Ok,
          "Cough + fast breathing, or SpO₂ < 92%, or difficulty breathing"
        );
        push(
          "ECC002",
          "Management of severe diarrhoea / dysentery",
          false,
          ecc002Ok,
          "(Diarrhoea or vomiting) + some/severe dehydration"
        );
        push("ECC003", "Management of neonatal jaundice", false, ecc003Ok, "Neonate + jaundice");
        push(
          "ECC004",
          "Management of neonatal sepsis",
          false,
          ecc004Ok,
          "Neonate + fever + danger signs"
        );
        push(
          "ECC005",
          "Management of premature / low birth weight",
          false,
          ecc005Ok,
          "Neonate + (BW < 2.5 kg or GA < 37 wk)"
        );
        push("ECC006", "Management of birth asphyxia", false, ecc006Ok, "Neonate + need for resuscitation");
        push(
          "ECC007",
          "Management of dengue haemorrhagic fever",
          false,
          ecc007Ok,
          "Fever + bleeding or positive Hess's test"
        );
        push(
          "ECC008",
          "Management of meningitis / encephalitis",
          false,
          ecc008Ok,
          "Fever + (seizure or neurological deficit)"
        );
        push("ECC009", "Management of febrile fits", false, ecc009Ok, "Child + fever + seizure");
        push("ECC010", "Management of accidents and injuries", true, ecc010Ok, "History of trauma");
        push(
          "ECC011",
          "Management of injuries requiring major surgery",
          true,
          ecc011Ok,
          "History of trauma (manual review)"
        );
        push(
          "ADD004",
          "Intensive care for premature / LBW",
          true,
          add004Ok,
          "ECC005 + ICU + inpatient stay ≥ 10 days"
        );
        push("ADD005", "Blood transfusion add-on", true, add005Ok, "Blood transfusion");
        push("ADD007", "Immunoglobulin for neonate", true, add007Ok, "Neonate (manual review)");

        return out;
      }

      function renderEligiblePackagesChips() {
        const el = document.getElementById("eligiblePackagesChips");
        if (!el) return;
        const packs = computeEligiblePackages();
        if (packs.length === 0) {
          el.innerHTML =
            '<p class="package-chips-empty">No ECC packages match yet. Complete demographics, vitals, danger signs, symptoms, hydration, neonatal data, etc.</p>';
          return;
        }
        el.innerHTML =
          '<ul class="ecc-package-chip-list">' +
          packs
            .map(function (p) {
              return (
                '<li class="ecc-package-chip">' +
                '<span class="ecc-package-chip__code">' +
                escapeHtml(p.code) +
                "</span>" +
                '<span class="ecc-package-chip__name">' +
                escapeHtml(p.name) +
                "</span>" +
                (p.manual ? '<span class="ecc-package-chip__badge">Manual review</span>' : "") +
                (p.reason
                  ? '<span class="ecc-package-chip__reason">' + escapeHtml(p.reason) + "</span>"
                  : "") +
                "</li>"
              );
            })
            .join("") +
          "</ul>";
      }

      function refreshEligiblePackageDropdown() {
        const sel = document.getElementById("eligiblePackageSelect");
        const hint = document.getElementById("packageEligibilityHint");
        if (!sel || !hint) return;
        const prev = sel.value;
        const packs = computeEligiblePackages();
        sel.innerHTML = "";
        const z = document.createElement("option");
        z.value = "";
        z.textContent = packs.length ? "— Select eligible package —" : "— No eligible package yet —";
        sel.appendChild(z);
        packs.forEach(function (p) {
          const o = document.createElement("option");
          o.value = p.code;
          o.textContent = p.code + " — " + p.name + (p.manual ? " · Manual review" : "");
          sel.appendChild(o);
        });
        if (packs.some(function (p) { return p.code === prev; })) sel.value = prev;
        else sel.value = "";
        if (packs.length === 0) {
          hint.innerHTML =
            "<strong>No package</strong> matches yet. Complete vitals, symptoms, hydration, neonatal data, etc.";
        } else {
          hint.innerHTML =
            "<strong>" +
            packs.length +
            " package(s)</strong> match. Select one in the dropdown to open its ECC UI below.";
        }
        renderEligiblePackagesChips();
        syncPackagePanelVisibility();
      }

      var ADD_ON_STATIC_OPTIONS = [
        { value: "ADD004", label: "Intensive care for premature" },
        { value: "ADD005", label: "Blood Transfusion" },
        { value: "ADD007", label: "Immunoglobulin for a neonate" }
      ];

      function refreshAddOnPackageDropdown() {
        const sel = document.getElementById("addOnServicePackage");
        const row = document.getElementById("addOnServicePackageRow");
        const hint = document.getElementById("addOnServicePackageHint");
        if (!sel || !row) return;
        const addOnYes = radioYes("hasAddOnService");
        const prev = sel.value;
        sel.innerHTML = "";
        const z = document.createElement("option");
        z.value = "";
        z.textContent = "— Select add-on package —";
        sel.appendChild(z);
        ADD_ON_STATIC_OPTIONS.forEach(function (opt) {
          const o = document.createElement("option");
          o.value = opt.value;
          o.textContent = opt.label;
          sel.appendChild(o);
        });
        if (["ADD004", "ADD005", "ADD007"].indexOf(prev) !== -1) sel.value = prev;
        else sel.value = "";
        if (hint) {
          hint.textContent =
            "Choose one: intensive care for premature, blood transfusion, or immunoglobulin for a neonate.";
        }
        sel.disabled = false;
        row.classList.toggle("is-hidden", !addOnYes);
        row.setAttribute("aria-hidden", addOnYes ? "false" : "true");
        if (!addOnYes) sel.value = "";
      }

      function syncPackagePanelVisibility() {
        const sel = document.getElementById("eligiblePackageSelect");
        const code = sel ? sel.value : "";
        document.querySelectorAll(".package-clinical-panel").forEach(function (panel) {
          const match = panel.getAttribute("data-package") === code;
          panel.classList.toggle("is-hidden", !match);
        });
        const ph = document.getElementById("packageUiPlaceholder");
        if (ph) {
          ph.classList.toggle("is-hidden", !!code);
        }
        const shell = document.getElementById("packageUiShell");
        if (shell) {
          shell.classList.toggle("package-ui-shell--has-selection", !!code);
        }
      }

      function collectPackageClinicalFields() {
        const sel = document.getElementById("eligiblePackageSelect");
        const code = sel ? sel.value : "";
        if (!code) return null;
        const panel = document.querySelector('.package-clinical-panel[data-package="' + code + '"]');
        if (!panel) return { code: code, fields: {} };
        const fields = {};
        const seenRadio = {};
        panel.querySelectorAll("input, select, textarea").forEach(function (el) {
          if (el.disabled) return;
          const n = el.name;
          if (!n) return;
          if (el.type === "radio") {
            if (el.checked) seenRadio[n] = el.value;
          } else if (el.type === "checkbox") {
            fields[n] = el.checked;
          } else if (el.type === "file") {
            const f = fileMeta(el);
            if (f) fields[n] = f;
            if (el.multiple && el.files && el.files.length > 1) {
              fields[n + "_list"] = Array.from(el.files).map(function (file) {
                return { name: file.name, size: file.size, type: file.type || null };
              });
            }
          } else {
            fields[n] = el.value.trim() === "" ? null : el.value.trim();
          }
        });
        Object.keys(seenRadio).forEach(function (k) {
          fields[k] = seenRadio[k];
        });
        const entry = computeEligiblePackages().find(function (p) { return p.code === code; });
        return { code: code, manualReview: entry ? entry.manual : false, fields: fields };
      }

      function copyInputValueById(sourceId, targetId) {
        const s = document.getElementById(sourceId);
        const t = document.getElementById(targetId);
        if (!s || !t) return;
        t.value = s.value;
      }

      function setRadioGroupValue(name, value) {
        if (value !== "yes" && value !== "no") return;
        const el = form.querySelector('input[name="' + name + '"][value="' + value + '"]');
        if (el) el.checked = true;
      }

      function setCheckboxById(id, checked) {
        const el = document.getElementById(id);
        if (el && el.type === "checkbox") el.checked = !!checked;
      }

      function prefillTextareaIfEmpty(id, text) {
        const el = document.getElementById(id);
        if (!el || el.tagName !== "TEXTAREA") return;
        const t = (text || "").trim();
        if (!t) return;
        if (!el.value.trim()) el.value = t;
      }

      function buildClinicalContextSnippet() {
        const parts = [];
        const cc = valueOrEmpty("chiefComplaint").trim();
        const pd = valueOrEmpty("provisionalDiagnosis").trim();
        if (cc) parts.push("Chief complaint: " + cc);
        if (pd) parts.push("Provisional diagnosis: " + pd);
        return parts.join("\n");
      }

      function syncMandatoryToEligiblePackagePanels() {
        const eligible = computeEligiblePackages();
        const codes = eligible.map(function (p) {
          return p.code;
        });

        function has(code) {
          return codes.indexOf(code) !== -1;
        }

        if (has("ECC001")) {
          if (!userEditedAutoBoundFields.pkgEcc001TemperatureC) {
            copyInputValueById("tempC", "pkg_ecc001_temperatureC");
          }
          if (!userEditedAutoBoundFields.pkgEcc001RespiratoryRate) {
            copyInputValueById("respiratoryRate", "pkg_ecc001_respiratoryRate");
          }
          if (!userEditedAutoBoundFields.pkgEcc001Spo2) {
            copyInputValueById("spo2RoomAir", "pkg_ecc001_spo2");
          }
          if (!userEditedAutoBoundFields.pkgEcc001CoughPresent) {
            setCheckboxById("pkg_ecc001_coughPresent", radioYes("cough"));
          }
        }

        if (has("ECC002")) {
          const d = radioValue("diarrhoea");
          const v = radioValue("vomiting");
          if (!userEditedAutoBoundFields.pkgEcc002IsDiarrhoea) {
            if (d === "yes" || v === "yes") setRadioGroupValue("pkg_ecc002_isDiarrhoea", "yes");
            else if (d === "no" && v === "no") setRadioGroupValue("pkg_ecc002_isDiarrhoea", "no");
          }
          const ap = radioValue("abdominalPain");
          if (!userEditedAutoBoundFields.pkgEcc002IsAbdominalPain) {
            if (ap === "yes" || ap === "no") setRadioGroupValue("pkg_ecc002_isAbdominalPain", ap);
          }
          const avpu = document.getElementById("avpu").value;
          const msMap = { A: "Normal", V: "Restless", P: "Lethargic", U: "Unconscious" };
          if (!userEditedAutoBoundFields.pkgEcc002MentalStatus && avpu && msMap[avpu]) {
            const ms = document.getElementById("pkg_ecc002_mentalStatus");
            if (ms && !String(ms.value || "").trim()) {
              ms.value = msMap[avpu];
            }
          }
        }

        if (has("ECC003")) {
          const j = radioValue("neonatalJaundice");
          if (j === "yes" || j === "no") setRadioGroupValue("pkg_ecc003_jaundiceVisible", j);
        }

        if (has("ECC008")) {
          const t = numOrNull("tempC");
          const dhfF = radioYes("dhfFeverSymptom");
          if ((t !== null && t > 37.5) || dhfF) setRadioGroupValue("pkg_ecc008_fever", "yes");
          else if (t !== null && t <= 37.5 && !dhfF) setRadioGroupValue("pkg_ecc008_fever", "no");
          const sz = radioValue("seizure");
          if (sz === "yes" || sz === "no") setRadioGroupValue("pkg_ecc008_seizures", sz);
        }

        if (has("ECC009")) {
          prefillTextareaIfEmpty("pkg_ecc009_notes", buildClinicalContextSnippet());
        }

        if (has("ECC010")) {
          prefillTextareaIfEmpty(
            "pkg_ecc010_injuryHistoryText",
            valueOrEmpty("chiefComplaint").trim()
          );
        }

        if (has("ECC011")) {
          prefillTextareaIfEmpty("pkg_ecc011_notes", buildClinicalContextSnippet());
        }

        if (has("ECC005")) {
          prefillTextareaIfEmpty("pkg_ecc005_notes", buildClinicalContextSnippet());
        }
        if (has("ECC006")) {
          prefillTextareaIfEmpty("pkg_ecc006_notes", buildClinicalContextSnippet());
        }
        if (has("ECC007")) {
          prefillTextareaIfEmpty("pkg_ecc007_notes", buildClinicalContextSnippet());
        }

        if (has("ADD004")) {
          prefillTextareaIfEmpty("pkg_add004_notes", buildClinicalContextSnippet());
        }
        if (has("ADD005")) {
          prefillTextareaIfEmpty(
            "pkg_add005_notes",
            document.getElementById("provisionalDiagnosis").value.trim()
          );
        }
        if (has("ADD007")) {
          prefillTextareaIfEmpty("pkg_add007_notes", buildClinicalContextSnippet());
        }
      }

      function syncDynamicUi() {
        const age = computeAgeFromDob();
        const ageForVitals = age && age.classification !== "invalid" ? age : null;
        const dobEl = document.getElementById("dateOfBirth");
        const comp = document.getElementById("computedAgeDisplay");
        const banner = document.getElementById("eccEligibilityBanner");
        const detail = document.getElementById("eccEligibilityDetail");

        if (!dobEl.value) {
          comp.textContent = "Enter date of birth.";
          banner.classList.remove("ineligible", "eligible");
          detail.innerHTML = "";
        } else if (age && age.classification === "invalid") {
          comp.textContent = age.display;
          banner.classList.add("ineligible");
          banner.classList.remove("eligible");
          detail.textContent = "Fix date of birth to continue.";
        } else if (age) {
          comp.textContent = age.display;
          if (!age.eccEligible) {
            banner.classList.add("ineligible");
            banner.classList.remove("eligible");
            detail.innerHTML = "<strong>Not eligible for ECC</strong> — patient older than 5 years.";
          } else {
            banner.classList.remove("ineligible");
            banner.classList.add("eligible");
            detail.innerHTML = "<strong>Within ECC age range</strong> (≤5 years).";
          }
        }

        const neonateApplicable = age && age.classification !== "invalid" && age.totalDays < 28;
        const neonMsg = document.getElementById("neonatalNotApplicable");
        const neonBlock = document.getElementById("neonatalFieldsBlock");
        neonMsg.classList.toggle("is-hidden", neonateApplicable);
        neonBlock.style.opacity = neonateApplicable ? "1" : "0.55";

        const inpatient = document.getElementById("serviceType").value === "inpatient";
        const discMsg = document.getElementById("dischargeOnlyInpatient");
        const discBlock = document.getElementById("dischargeFieldsBlock");
        discMsg.classList.toggle("is-hidden", inpatient);
        discBlock.style.opacity = inpatient ? "1" : "0.55";

        const labYes = document.getElementById("hasLabTest").checked;
        const labRow = document.getElementById("labChartRow");
        labRow.classList.toggle("is-hidden", !labYes);
        labRow.setAttribute("aria-hidden", labYes ? "false" : "true");
        if (!labYes) document.getElementById("labSummaryChart").value = "";

        const imgYes = document.getElementById("hasImage").checked;
        const imgBlock = document.getElementById("imagingDetailsBlock");
        const imagingModalityInputs = form.querySelectorAll('input[name="imagingModality"]');
        const imagingFile = document.getElementById("imagingFile");
        const imagingFileHint = document.getElementById("imagingFileHint");
        const imagingFileNames = document.getElementById("imagingFileNames");
        imgBlock.classList.toggle("is-hidden", !imgYes);
        imgBlock.setAttribute("aria-hidden", imgYes ? "false" : "true");
        if (!imgYes) {
          Array.from(imagingModalityInputs).forEach(function (el) {
            el.checked = false;
          });
          imagingSelectedFiles = [];
          imagingFile.value = "";
        }
        var selectedImagingTypes = 0;
        if (imagingModalityInputs && imagingModalityInputs.length) {
          selectedImagingTypes = Array.from(imagingModalityInputs).filter(function (el) {
            return el.checked;
          }).length;
        }
        imagingFile.disabled = !imgYes;
        if (!imgYes) {
          imagingSelectedFiles = [];
          imagingFile.value = "";
        }
        if (imgYes && selectedImagingTypes > 0 && imagingSelectedFiles.length > selectedImagingTypes) {
          applyImagingFilesToInput(selectedImagingTypes);
        }
        if (imagingFileHint) {
          imagingFileHint.textContent = !imgYes
            ? "Enable Imaging first to upload one or more images."
            : "Upload one or more images for the selected imaging type(s).";
        }
        if (imagingFileNames) {
          if (!imgYes || !imagingFile.files || imagingFile.files.length === 0) {
            imagingFileNames.innerHTML = "";
          } else {
            var names = Array.from(imagingFile.files).map(function (f) { return f.name; });
            imagingFileNames.innerHTML = names
              .map(function (name) { return "<li>" + escapeHtml(name) + "</li>"; })
              .join("");
          }
        }

        const procYes = radioYes("hasProcedure");
        const procRow = document.getElementById("procedureNameRow");
        procRow.classList.toggle("is-hidden", !procYes);
        procRow.setAttribute("aria-hidden", procYes ? "false" : "true");
        if (!procYes) document.getElementById("procedureName").value = "";

        const t = numOrNull("tempC");
        let tempHtml = "";
        if (t === null) tempHtml = "";
        else if (t < 36) tempHtml = "<span class='tag-danger'>Hypothermia (&lt;36 °C)</span>";
        else if (t < 36.5) tempHtml = "<span class='tag-danger'>Below normal range</span>";
        else if (t <= 37.5) tempHtml = "<span class='tag-ok'>Within normal 36.5–37.5 °C</span>";
        else if (t <= 38) tempHtml = "<span class='tag-danger'>Fever (&gt;37.5 °C)</span>";
        else tempHtml = "<span class='tag-danger'>Hyperthermia (&gt;38 °C)</span>";
        setHint(document.getElementById("tempInterpretation"), tempHtml);
        if (t !== null && !userEditedAutoBoundFields.dhfFeverSymptom) {
          if (t > 37.5) setRadioGroupValue("dhfFeverSymptom", "yes");
          else setRadioGroupValue("dhfFeverSymptom", "no");
        }

        const hr = numOrNull("heartRateBpm");
        const hrR = hrNormalRange(ageForVitals);
        let hrHtml = "";
        if (hr !== null && ageForVitals && ageForVitals.eccEligible) {
          if (hr < hrR.min || hr > hrR.max) hrHtml = "<span class='tag-danger'>Outside expected " + hrR.label + "</span>";
          else hrHtml = "<span class='tag-ok'>Within " + hrR.label + "</span>";
        } else if (hr !== null) hrHtml = "<span class='hint'>Expected range depends on age (enter DOB).</span>";
        setHint(document.getElementById("hrInterpretation"), hrHtml);

        const rr = numOrNull("respiratoryRate");
        const rrTh = rrFastBreathingThreshold(ageForVitals);
        let rrHtml = "";
        if (rr !== null && !userEditedAutoBoundFields.respiratoryDistress) {
          setRadioGroupValue("respiratoryDistress", rr < 60 ? "no" : "yes");
        }
        if (rr !== null && rrTh.threshold !== null && ageForVitals && ageForVitals.eccEligible) {
          if (rr >= rrTh.threshold) rrHtml = "<span class='tag-danger'>Fast breathing (≥" + rrTh.threshold + "/min) — " + rrTh.label + "</span>";
          else rrHtml = "<span class='tag-ok'>Below fast-breathing threshold — " + rrTh.label + "</span>";
        } else if (rr !== null) rrHtml = "<span class='hint'>" + rrTh.label + "</span>";
        setHint(document.getElementById("rrInterpretation"), rrHtml);

        const spo2 = numOrNull("spo2RoomAir");
        let spHtml = "";
        if (spo2 !== null) {
          if (spo2 < 92) spHtml = "<span class='tag-danger'>Danger sign: SpO₂ &lt;92% on room air</span>";
          else spHtml = "<span class='tag-ok'>SpO₂ ≥92%</span>";
        }
        setHint(document.getElementById("spo2Interpretation"), spHtml);

        const avpu = document.getElementById("avpu").value;
        let avHtml = "";
        if (avpu === "V" || avpu === "P" || avpu === "U") avHtml = "<span class='tag-danger'>Danger sign: not Alert on AVPU</span>";
        else if (avpu === "A") avHtml = "<span class='tag-ok'>Alert</span>";
        setHint(document.getElementById("avpuInterpretation"), avHtml);

        const adm = document.getElementById("admissionOrOpdDate").value;
        const dis = document.getElementById("dischargeDate").value;
        const losEl = document.getElementById("lengthOfStayDisplay");
        if (inpatient && adm && dis) {
          const a = new Date(adm + "T12:00:00");
          const d = new Date(dis + "T12:00:00");
          const los = Math.max(0, Math.round((d - a) / 86400000));
          losEl.value = los + " day(s)";
        } else {
          losEl.value = "";
        }

        refreshEligiblePackageDropdown();
        syncMandatoryToEligiblePackagePanels();
        refreshAddOnPackageDropdown();
      }

      function updateStepUi() {
        form.querySelectorAll(".step-panel").forEach(function (panel) {
          var n = Number(panel.getAttribute("data-step"));
          panel.classList.toggle("is-active", n === currentStep);
        });
        document.querySelectorAll("#stepsProgress li").forEach(function (li) {
          var n = Number(li.getAttribute("data-step-indicator"));
          li.classList.remove("is-current", "is-done");
          if (n < currentStep) li.classList.add("is-done");
          if (n === currentStep) li.classList.add("is-current");
        });
        btnPrev.disabled = currentStep === 1;
        var last = currentStep === TOTAL_STEPS;
        btnNext.hidden = last;
        finalStepActions.classList.toggle("is-hidden", !last);
        finalStepActions.setAttribute("aria-hidden", last ? "false" : "true");
        window.scrollTo({ top: 0, behavior: "smooth" });
        syncDynamicUi();
      }

      function goToStep(n) {
        if (n >= 1 && n <= TOTAL_STEPS) {
          currentStep = n;
          updateStepUi();
        }
      }

      function collectPayload() {
        const age = computeAgeFromDob();
        const ageForVitals = age && age.classification !== "invalid" ? age : null;
        const neonateApplicable = age && age.classification !== "invalid" && age.totalDays < 28;
        const inpatient = document.getElementById("serviceType").value === "inpatient";

        const t = numOrNull("tempC");
        const feverFromVitals = t !== null && t > 37.5;

        const hr = numOrNull("heartRateBpm");
        const hrR = hrNormalRange(ageForVitals);
        const hrAbnormal =
          hr !== null && ageForVitals && ageForVitals.eccEligible && (hr < hrR.min || hr > hrR.max);

        const rr = numOrNull("respiratoryRate");
        const rrTh = rrFastBreathingThreshold(ageForVitals);
        const fastBreathing =
          rr !== null && rrTh.threshold !== null && ageForVitals && ageForVitals.eccEligible && rr >= rrTh.threshold;

        const spo2 = numOrNull("spo2RoomAir");
        const hypoxia = spo2 !== null && spo2 < 92;

        const avpu = document.getElementById("avpu").value;
        const avpuDanger = avpu === "V" || avpu === "P" || avpu === "U";

        let lengthOfStayDays = null;
        const adm = document.getElementById("admissionOrOpdDate").value;
        const dis = document.getElementById("dischargeDate").value;
        if (inpatient && adm && dis) {
          const a = new Date(adm + "T12:00:00");
          const d = new Date(dis + "T12:00:00");
          lengthOfStayDays = Math.max(0, Math.round((d - a) / 86400000));
        }

        return {
          patientDemographics: {
            dateOfBirth: document.getElementById("dateOfBirth").value || null,
            ageComputed: age
              ? {
                  totalDays: age.totalDays,
                  ageYears: age.ageYears,
                  ageMonths: age.ageMonths,
                  ageDays: age.ageDays,
                  totalMonths: age.totalMonths,
                  classification: age.classification,
                  displayPlain: age.display
                }
              : null,
            eccEligibleAge: age ? age.eccEligible : null,
            sex: radioValue("sex"),
            weightKg: numOrNull("weightKg")
          },
          chiefComplaint: {
            text: valueOrEmpty("chiefComplaint").trim() || null,
            duration: numOrNull("chiefComplaintDuration"),
            durationUnit: valueOrEmpty("chiefComplaintDurationUnit") || null,
            onset: radioValue("chiefComplaintOnset")
          },
          vitalSigns: {
            tempC: t,
            tempInterpretation:
              t === null
                ? null
                : t < 36
                  ? "hypothermia"
                  : t < 36.5
                    ? "below_normal_band"
                    : t <= 37.5
                      ? "normal_band"
                      : t <= 38
                        ? "fever"
                        : "hyperthermia",
            feverFromVitals,
            heartRateBpm: hr,
            heartRateExpectedRange: ageForVitals && ageForVitals.eccEligible ? hrR : null,
            heartRateAbnormalForAge: hrAbnormal,
            respiratoryRate: rr,
            fastBreathingByAge: fastBreathing,
            fastBreathingRule: rrTh,
            systolicBpMmHg: numOrNull("systolicBp"),
            diastolicBpMmHg: numOrNull("diastolicBp"),
            spo2RoomAir: spo2,
            hypoxiaRoomAir: hypoxia,
            avpu,
            avpuDanger
          },
          generalDangerSigns: {
            respiratoryDistress: radioYes("respiratoryDistress"),
            signsOfShock: radioYes("signsOfShock"),
            activeBleeding: radioYes("activeBleeding"),
            convulsions: radioYes("convulsions"),
            feedingDifficulty: radioYes("feedingDifficulty")
          },
          generalSymptomScreening: {
            cough: radioYes("cough"),
            difficultyBreathing: radioYes("difficultyBreathing"),
            diarrhoea: radioYes("diarrhoea"),
            vomiting: radioYes("vomiting"),
            abdominalPain: radioYes("abdominalPain"),
            seizure: radioYes("seizure"),
            neurologicalDeficit: radioYes("neurologicalDeficit"),
            dhfFeverSymptom: radioYes("dhfFeverSymptom"),
            feverFromVitalsForDhf: feverFromVitals,
            mucosalBleeding: radioYes("mucosalBleeding"),
            hessTest: document.getElementById("hessTest").value || null,
            historyOfInjury: radioYes("historyOfInjury"),
            hydrationStatus: document.getElementById("hydrationStatus").value || null
          },
          neonatalScreening: neonateApplicable
            ? {
                feedingStatus: document.getElementById("feedingStatusNeonatal").value || null,
                temperatureInstability: radioYes("temperatureInstability"),
                jaundice: radioYes("neonatalJaundice"),
                birthWeightKg: numOrNull("birthWeightKg"),
                gestationalAgeWeeks: numOrNull("gestationalAgeWeeks"),
                needResuscitation: radioYes("needResuscitation")
              }
            : null,
          initialClinicalAssessment: {
            assessmentDate: document.getElementById("assessmentDate").value || null,
            provisionalDiagnosis: document.getElementById("provisionalDiagnosis").value.trim() || null,
            serviceType: document.getElementById("serviceType").value || null,
            admissionOrOpdDate: document.getElementById("admissionOrOpdDate").value || null,
            admissionTime: document.getElementById("admissionTime").value || null,
            referredBy: document.getElementById("referredBy").value.trim() || null
          },
          eligiblePackagesComputed: computeEligiblePackages(),
          selectedEligiblePackage: document.getElementById("eligiblePackageSelect").value || null,
          packageSpecificClinical: collectPackageClinicalFields(),
          discharge: inpatient
            ? {
                dischargeDate: document.getElementById("dischargeDate").value || null,
                lengthOfHospitalizationDays: lengthOfStayDays,
                dischargeStatus: document.getElementById("dischargeStatus").value || null
              }
            : null,
          lab: {
            hasLabTest: document.getElementById("hasLabTest").checked,
            labSummaryChart: document.getElementById("hasLabTest").checked
              ? fileMeta(document.getElementById("labSummaryChart"))
              : null
          },
          imaging: {
            hasImage: document.getElementById("hasImage").checked,
            imagingModality: document.getElementById("hasImage").checked
              ? (function () {
                  const chosen = Array.from(
                    form.querySelectorAll('input[name="imagingModality"]:checked')
                  ).map(function (el) { return el.value; });
                  return chosen.length ? chosen : null;
                })()
              : null,
            imagingFile: document.getElementById("hasImage").checked
              ? (function () {
                  const el = document.getElementById("imagingFile");
                  if (!el || !el.files || !el.files.length) return null;
                  if (el.multiple && el.files.length > 1) {
                    return Array.from(el.files).map(function (file) {
                      return { name: file.name, size: file.size, type: file.type || null };
                    });
                  }
                  return fileMeta(el);
                })()
              : null
          },
          treatment: {
            isOralMedication: radioYes("isOralMedication"),
            isIvMedication: radioYes("isIvMedication"),
            hasProcedure: radioYes("hasProcedure"),
            procedureName: radioYes("hasProcedure")
              ? document.getElementById("procedureName").value.trim() || null
              : null,
            isOxygenTherapy: radioYes("isOxygenTherapy"),
            isBloodTransfusion: radioYes("isBloodTransfusion"),
            isICU: radioYes("isICU"),
            isHDU: radioYes("isHDU"),
            hasAddOnService: radioYes("hasAddOnService"),
            addOnEligiblePackage: radioYes("hasAddOnService")
              ? document.getElementById("addOnServicePackage").value || null
              : null,
            other: document.getElementById("treatmentOther").value.trim() || null,
            documentUpload: (function () {
              const el = document.getElementById("documentUpload");
              if (!el || !el.files || !el.files.length) return null;
              if (el.multiple && el.files.length > 1) {
                return Array.from(el.files).map(function (file) {
                  return { name: file.name, size: file.size, type: file.type || null };
                });
              }
              return fileMeta(el);
            })()
          }
        };
      }

      function escapeHtml(s) {
        if (s === null || s === undefined) return "";
        return String(s)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      }

      function emptyDash() {
        return '<span class="cr-empty">—</span>';
      }

      function formatScalar(value) {
        if (value === null || value === undefined || value === "") return emptyDash();
        if (typeof value === "boolean") return escapeHtml(value ? "Yes" : "No");
        if (typeof value === "number") {
          if (Number.isNaN(value)) return emptyDash();
          return escapeHtml(String(value));
        }
        if (typeof value === "object") {
          if (value.name !== undefined && value.size !== undefined) {
            var kb = value.size != null ? Math.round(value.size / 1024) : null;
            return (
              escapeHtml(value.name) +
              (kb != null ? ' <span class="cr-tag">' + kb + " KB</span>" : "")
            );
          }
          if (Array.isArray(value)) {
            if (value.length === 0) return emptyDash();
            return (
              '<ul class="cr-list">' +
              value
                .map(function (item) {
                  return "<li>" + formatScalar(item) + "</li>";
                })
                .join("") +
              "</ul>"
            );
          }
          return (
            '<pre class="output-json" style="max-height:12rem;padding:0.5rem;font-size:0.75rem">' +
            escapeHtml(JSON.stringify(value, null, 2)) +
            "</pre>"
          );
        }
        return escapeHtml(String(value));
      }

      function row(label, value) {
        return "<dt>" + escapeHtml(label) + "</dt><dd>" + formatScalar(value) + "</dd>";
      }

      function section(title, rowsHtml) {
        return (
          '<section class="cr-section"><h3 class="cr-h">' +
          escapeHtml(title) +
          '</h3><dl class="cr-dl">' +
          rowsHtml +
          "</dl></section>"
        );
      }

      function humanizePkgFieldKey(key) {
        return key
          .replace(/^pkg_[A-Za-z0-9]+_/i, "")
          .replace(/_/g, " ")
          .replace(/\b\w/g, function (c) {
            return c.toUpperCase();
          });
      }

      function formatClinicalReportHtml(data) {
        var parts = [];
        parts.push(
          '<header class="cr-doc-header"><h2 class="cr-doc-title">Clinical summary</h2><p class="cr-doc-meta">Generated: ' +
            escapeHtml(new Date().toLocaleString()) +
            "</p></header>"
        );

        var pd = data.patientDemographics;
        var pdRows = "";
        pdRows += row("Date of birth", pd.dateOfBirth);
        pdRows += row(
          "Age (years, months, days)",
          pd.ageComputed && pd.ageComputed.classification !== "invalid"
            ? pd.ageComputed.ageYears +
              " y, " +
              pd.ageComputed.ageMonths +
              " mo, " +
              pd.ageComputed.ageDays +
              " d"
            : null
        );
        pdRows += row(
          "Age (full text)",
          pd.ageComputed ? pd.ageComputed.displayPlain || pd.ageComputed.classification : null
        );
        pdRows += row(
          "ECC age eligibility",
          pd.eccEligibleAge === true
            ? "Eligible (≤5 years)"
            : pd.eccEligibleAge === false
              ? "Not eligible (>5 years)"
              : null
        );
        var sex = pd.sex;
        if (sex === "male") sex = "Male";
        else if (sex === "female") sex = "Female";
        pdRows += row("Sex", sex);
        pdRows += row("Weight (kg)", pd.weightKg);
        parts.push(section("Patient demographics", pdRows));

        var cc = data.chiefComplaint;
        if (cc && (cc.text || cc.duration != null || cc.onset)) {
          var ccRows = "";
          ccRows += row("Complaint", cc.text);
          ccRows += row(
            "Duration",
            cc.duration != null && cc.durationUnit
              ? String(cc.duration) + " " + cc.durationUnit
              : cc.duration != null
                ? String(cc.duration)
                : null
          );
          ccRows += row("Onset", cc.onset);
          parts.push(section("Chief complaint", ccRows));
        }

        var vs = data.vitalSigns;
        var ti = vs.tempInterpretation;
        if (ti === "hypothermia") ti = "Hypothermia (<36 °C)";
        else if (ti === "below_normal_band") ti = "Below normal band (36–36.5 °C)";
        else if (ti === "normal_band") ti = "Normal band (36.5–37.5 °C)";
        else if (ti === "fever") ti = "Fever (>37.5 °C)";
        else if (ti === "hyperthermia") ti = "Hyperthermia (>38 °C)";
        var vsRows = "";
        vsRows += row("Temperature (°C)", vs.tempC);
        vsRows += row("Temperature interpretation", ti);
        vsRows += row("Fever on vitals (>37.5 °C)", vs.feverFromVitals);
        vsRows += row("Heart rate (bpm)", vs.heartRateBpm);
        if (vs.heartRateExpectedRange && vs.heartRateExpectedRange.label) {
          vsRows += row("Expected HR range (age-based)", vs.heartRateExpectedRange.label);
        }
        vsRows += row("HR outside expected range for age", vs.heartRateAbnormalForAge);
        vsRows += row("Respiratory rate (/min)", vs.respiratoryRate);
        vsRows += row("Fast breathing (age rule)", vs.fastBreathingByAge);
        if (vs.fastBreathingRule && vs.fastBreathingRule.label) {
          vsRows += row("RR threshold rule", vs.fastBreathingRule.label);
        }
        vsRows += row("Systolic BP (mmHg)", vs.systolicBpMmHg);
        vsRows += row("Diastolic BP (mmHg)", vs.diastolicBpMmHg);
        vsRows += row("SpO₂ room air (%)", vs.spo2RoomAir);
        vsRows += row("Hypoxia (SpO₂ <92%)", vs.hypoxiaRoomAir);
        vsRows += row("AVPU", vs.avpu);
        vsRows += row("AVPU danger (not Alert)", vs.avpuDanger);
        parts.push(section("Vital signs", vsRows));

        var gds = data.generalDangerSigns;
        var gdsRows = "";
        gdsRows += row("Respiratory distress", gds.respiratoryDistress);
        gdsRows += row("Signs of shock", gds.signsOfShock);
        gdsRows += row("Active bleeding", gds.activeBleeding);
        gdsRows += row("Convulsions", gds.convulsions);
        gdsRows += row("Feeding difficulty / not feeding", gds.feedingDifficulty);
        parts.push(section("General danger signs", gdsRows));

        var gss = data.generalSymptomScreening;
        var gssRows = "";
        gssRows += row("Cough", gss.cough);
        gssRows += row("Difficulty breathing", gss.difficultyBreathing);
        gssRows += row("Diarrhoea", gss.diarrhoea);
        gssRows += row("Vomiting", gss.vomiting);
        gssRows += row("Abdominal pain", gss.abdominalPain);
        gssRows += row("Seizure", gss.seizure);
        gssRows += row("Neurological deficit", gss.neurologicalDeficit);
        gssRows += row("DHF fever symptom", gss.dhfFeverSymptom);
        gssRows += row("Fever from vitals (DHF context)", gss.feverFromVitalsForDhf);
        gssRows += row("Mucosal bleeding", gss.mucosalBleeding);
        var hess = gss.hessTest;
        if (hess === "positive") hess = "Positive";
        else if (hess === "negative") hess = "Negative";
        else if (hess === "normal") hess = "Normal";
        else if (hess === "not_done") hess = "Not done";
        gssRows += row("Hess test", hess);
        gssRows += row("History of injury", gss.historyOfInjury);
        var hyd = gss.hydrationStatus;
        if (hyd === "normal") hyd = "Normal";
        else if (hyd === "some_dehydration") hyd = "Some dehydration";
        else if (hyd === "severe_dehydration") hyd = "Severe dehydration";
        gssRows += row("Hydration status", hyd);
        parts.push(section("Symptom screening", gssRows));

        if (data.neonatalScreening) {
          var ns = data.neonatalScreening;
          var nsRows = "";
          nsRows += row("Feeding status", ns.feedingStatus);
          nsRows += row("Temperature instability", ns.temperatureInstability);
          nsRows += row("Jaundice", ns.jaundice);
          nsRows += row("Birth weight (kg)", ns.birthWeightKg);
          nsRows += row("Gestational age (weeks)", ns.gestationalAgeWeeks);
          nsRows += row("Need for resuscitation", ns.needResuscitation);
          parts.push(section("Neonatal screening (<28 days)", nsRows));
        } else {
          parts.push(
            section(
              "Neonatal screening",
              row("Note", "Not applicable — patient age 28 days or older.")
            )
          );
        }

        var ica = data.initialClinicalAssessment;
        var icaRows = "";
        icaRows += row("Assessment date", ica.assessmentDate);
        icaRows += row("Provisional diagnosis", ica.provisionalDiagnosis);
        var st = ica.serviceType;
        if (st === "inpatient") st = "Inpatient";
        else if (st === "outpatient") st = "Outpatient";
        icaRows += row("Type of service", st);
        icaRows += row("Admission / OPD date", ica.admissionOrOpdDate);
        icaRows += row("Admission time", ica.admissionTime);
        icaRows += row("Referred by", ica.referredBy);
        parts.push(section("Clinical assessment", icaRows));

        var packs = data.eligiblePackagesComputed || [];
        var packHtml = "";
        if (packs.length === 0) {
          packHtml = '<p class="cr-doc-meta">No packages match current routing rules.</p>';
        } else {
          packHtml = '<ul class="cr-list">';
          packs.forEach(function (p) {
            packHtml +=
              "<li><strong>" +
              escapeHtml(p.code) +
              "</strong> — " +
              escapeHtml(p.name) +
              (p.manual ? ' <span class="cr-tag">Manual review</span>' : "") +
              (p.reason
                ? "<br/><span class=\"cr-doc-meta\">" + escapeHtml(p.reason) + "</span>"
                : "") +
              "</li>";
          });
          packHtml += "</ul>";
        }
        parts.push(
          '<section class="cr-section"><h3 class="cr-h">' +
            escapeHtml("Eligible packages (computed)") +
            "</h3>" +
            packHtml +
            "</section>"
        );

        var sel = data.selectedEligiblePackage;
        parts.push(
          section(
            "Selected package for documentation",
            row("Package code", sel || null)
          )
        );

        var psc = data.packageSpecificClinical;
        if (psc && psc.code) {
          var pfRows = "";
          pfRows += row("Package", psc.code);
          // pfRows += row("Manual review flag", psc.manualReview);
          if (psc.fields && Object.keys(psc.fields).length) {
            Object.keys(psc.fields).forEach(function (k) {
              pfRows += row(humanizePkgFieldKey(k), psc.fields[k]);
            });
          } else {
            pfRows += row("Package-specific fields", "None entered");
          }
          parts.push(section("Package-specific clinical details", pfRows));
        } else {
          parts.push(
            section(
              "Package-specific clinical details",
              row("Status", "No package selected in the dropdown.")
            )
          );
        }

        if (data.discharge) {
          var dch = data.discharge;
          var dRows = "";
          dRows += row("Discharge date", dch.dischargeDate);
          dRows += row("Length of stay (days)", dch.lengthOfHospitalizationDays);
          var ds = dch.dischargeStatus;
          if (ds === "recovered") ds = "Recovered";
          else if (ds === "improved") ds = "Improved";
          else if (ds === "referred") ds = "Referred";
          else if (ds === "death") ds = "Death";
          dRows += row("Discharge status", ds);
          parts.push(section("Discharge", dRows));
        } else {
          parts.push(
            '<section class="cr-section"><h3 class="cr-h">' +
              escapeHtml("Discharge") +
              '</h3><p class="cr-doc-meta">Not applicable (outpatient or no discharge data).</p></section>'
          );
        }

        var lab = data.lab;
        var labRows = "";
        labRows += row("Lab summary chart requested", lab.hasLabTest);
        labRows += row("Lab file attached", lab.labSummaryChart);
        parts.push(section("Laboratory", labRows));

        var img = data.imaging;
        var imgRows = "";
        imgRows += row("Imaging details provided", img.hasImage);
        imgRows += row("Modality", img.imagingModality);
        imgRows += row("Imaging file", img.imagingFile);
        parts.push(section("Imaging", imgRows));

        var tr = data.treatment;
        var trRows = "";
        trRows += row("Oral medication", tr.isOralMedication);
        trRows += row("IV medication", tr.isIvMedication);
        trRows += row("Procedure performed", tr.hasProcedure);
        trRows += row("Procedure name", tr.procedureName);
        trRows += row("Oxygen therapy", tr.isOxygenTherapy);
        trRows += row("Blood transfusion", tr.isBloodTransfusion);
        trRows += row("ICU", tr.isICU);
        trRows += row("HDU", tr.isHDU);
        trRows += row("Add-on service", tr.hasAddOnService);
        trRows += row("Add-on package ", tr.addOnEligiblePackage);
        trRows += row("Other (free text)", tr.other);
        trRows += row("Document upload", tr.documentUpload);
        parts.push(section("Medications & procedures", trRows));

        return parts.join("");
      }

      function markUserEditedAutoBoundFields(target) {
        if (!target) return;
        if (target.name === "respiratoryDistress") {
          userEditedAutoBoundFields.respiratoryDistress = true;
        }
        if (target.name === "dhfFeverSymptom") {
          userEditedAutoBoundFields.dhfFeverSymptom = true;
        }
        if (target.name === "pkg_ecc001_coughPresent") {
          userEditedAutoBoundFields.pkgEcc001CoughPresent = true;
        }
        if (target.name === "pkg_ecc001_temperatureC") {
          userEditedAutoBoundFields.pkgEcc001TemperatureC = true;
        }
        if (target.name === "pkg_ecc001_respiratoryRate") {
          userEditedAutoBoundFields.pkgEcc001RespiratoryRate = true;
        }
        if (target.name === "pkg_ecc001_spo2") {
          userEditedAutoBoundFields.pkgEcc001Spo2 = true;
        }
        if (target.name === "pkg_ecc002_isDiarrhoea") {
          userEditedAutoBoundFields.pkgEcc002IsDiarrhoea = true;
        }
        if (target.name === "pkg_ecc002_isAbdominalPain") {
          userEditedAutoBoundFields.pkgEcc002IsAbdominalPain = true;
        }
        if (target.name === "pkg_ecc002_mentalStatus") {
          userEditedAutoBoundFields.pkgEcc002MentalStatus = true;
        }
      }

      form.addEventListener("input", function (e) {
        var target = e.target;
        markUserEditedAutoBoundFields(target);
        syncDynamicUi();
      });
      form.addEventListener("change", function (e) {
        var target = e.target;
        if (target && target.id === "imagingFile" && target.files && target.files.length) {
          var selectedImagingTypes = Array.from(
            form.querySelectorAll('input[name="imagingModality"]:checked')
          ).length;
          var keep = {};
          imagingSelectedFiles.forEach(function (file) {
            keep[file.name + "::" + file.size + "::" + file.lastModified] = file;
          });
          Array.from(target.files).forEach(function (file) {
            keep[file.name + "::" + file.size + "::" + file.lastModified] = file;
          });
          imagingSelectedFiles = Object.keys(keep).map(function (k) { return keep[k]; });
          if (selectedImagingTypes > 0) {
            applyImagingFilesToInput(selectedImagingTypes);
          } else {
            applyImagingFilesToInput(imagingSelectedFiles.length);
          }
        }
        markUserEditedAutoBoundFields(target);
        syncDynamicUi();
      });
      document.getElementById("eligiblePackageSelect").addEventListener("change", syncPackagePanelVisibility);
      syncDynamicUi();
      updateStepUi();

      btnPrev.addEventListener("click", function () {
        if (currentStep > 1) {
          currentStep -= 1;
          updateStepUi();
        }
      });

      btnNext.addEventListener("click", function () {
        if (currentStep < TOTAL_STEPS) {
          currentStep += 1;
          updateStepUi();
        }
      });

      document.getElementById("stepsProgress").addEventListener("click", function (e) {
        var li = e.target.closest("li[data-step-indicator]");
        if (li) goToStep(Number(li.getAttribute("data-step-indicator")));
      });

      document.getElementById("stepsProgress").addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var li = e.target.closest("li[data-step-indicator]");
        if (li) {
          e.preventDefault();
          goToStep(Number(li.getAttribute("data-step-indicator")));
        }
      });

      document.getElementById("btnCollect").addEventListener("click", function () {
        const data = collectPayload();
        clinicalReport.innerHTML = formatClinicalReportHtml(data);
        outputJson.textContent = JSON.stringify(data, null, 2);
        clinicalReportWrap.hidden = false;
        clinicalReportWrap.scrollIntoView({ behavior: "smooth", block: "start" });
        console.log("Mandatory clinical data", data);
      });

      document.getElementById("btnPrintReport").addEventListener("click", function () {
        window.print();
      });

      document.getElementById("btnReset").addEventListener("click", function () {
        form.reset();
        currentStep = 1;
        userEditedAutoBoundFields.respiratoryDistress = false;
        userEditedAutoBoundFields.dhfFeverSymptom = false;
        userEditedAutoBoundFields.pkgEcc001CoughPresent = false;
        userEditedAutoBoundFields.pkgEcc001TemperatureC = false;
        userEditedAutoBoundFields.pkgEcc001RespiratoryRate = false;
        userEditedAutoBoundFields.pkgEcc001Spo2 = false;
        userEditedAutoBoundFields.pkgEcc002IsDiarrhoea = false;
        userEditedAutoBoundFields.pkgEcc002IsAbdominalPain = false;
        userEditedAutoBoundFields.pkgEcc002MentalStatus = false;
        imagingSelectedFiles = [];
        document.getElementById("lengthOfStayDisplay").value = "";
        syncDynamicUi();
        updateStepUi();
        clinicalReportWrap.hidden = true;
        clinicalReport.innerHTML = "";
        outputJson.textContent = "";
      });

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        document.getElementById("btnCollect").click();
      });
    
}
