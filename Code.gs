var SPREADSHEET_ID = "1T2ZDGyqfLnrSMdaSpYrD46CdeUZUOeRbSOFvziTbEao";

function doGet(e) {
  e = e || { parameter: {} };
  var action = (e.parameter && e.parameter.action) || "progress";
  var result;
  if (action === "log") {
    var payload = {};
    try { payload = JSON.parse(e.parameter.payload || "{}"); } catch (err) { payload = {}; }
    logEvent(payload);
    result = { ok: true };
  } else {
    result = getProgress();
  }
  return jsonOutput(result, e.parameter && e.parameter.callback);
}

function doPost(e) {
  var payload = {};
  try {
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    }
  } catch (err) {
    payload = {};
  }
  logEvent(payload);
  return jsonOutput({ ok: true }, null);
}

function jsonOutput(obj, callback) {
  var text = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + "(" + text + ")")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(text)
    .setMimeType(ContentService.MimeType.JSON);
}

function logEvent(payload) {
  payload = payload || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName("Activity");
    var percent = payload.percent;
    if (percent === "" || percent === null || typeof percent === "undefined") {
      percent = "";
    }
    var detail = String(payload.detail || "");
    if (payload.questionId) {
      detail = (detail ? detail + " " : "") + "id:" + payload.questionId;
    }
    if (payload.learner) {
      detail = (detail ? detail + " " : "") + "learner:" + payload.learner;
    }
    sh.appendRow([
      new Date(),
      String(payload.event || ""),
      String(payload.set || ""),
      String(payload.question || ""),
      String(payload.chosen || ""),
      String(payload.correctAnswer || ""),
      String(payload.result || ""),
      String(payload.score || ""),
      percent,
      payload.missedCount === 0 || payload.missedCount ? payload.missedCount : "",
      payload.durationSec === 0 || payload.durationSec ? payload.durationSec : "",
      String(payload.sessionId || ""),
      detail
    ]);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function learnerName(detail) {
  var m = String(detail || "").match(/learner:(.*)$/);
  var name = m ? m[1].trim() : "Ashley";
  return name || "Ashley";
}

function emptySets(setNames) {
  var sets = {};
  setNames.forEach(function (name) {
    sets[name] = { name: name, completions: 0, bestPercent: null, lastPercent: null, lastFinished: null, lastScore: null, answered: 0, correct: 0, accuracy: null };
  });
  return sets;
}

function missedFrom(lastById) {
  var missed = [];
  Object.keys(lastById).forEach(function (id) {
    if (lastById[id].result === "Wrong") {
      missed.push({
        questionId: id,
        set: lastById[id].set,
        question: lastById[id].question,
        chosen: lastById[id].chosen,
        correctAnswer: lastById[id].correctAnswer,
        time: lastById[id].time
      });
    }
  });
  return missed;
}

function summarizeSets(sets, setNames) {
  return setNames.map(function (name) {
    var s = sets[name];
    s.accuracy = s.answered ? s.correct / s.answered : null;
    return s;
  });
}

function getProgress() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sh = ss.getSheetByName("Activity");
  var values = sh.getDataRange().getValues();
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var r = values[i];
    if (!r[0] && !r[1]) continue;
    var detail = String(r[12] || "");
    var idMatch = detail.match(/id:([^\s]+)/);
    rows.push({
      time: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
      event: String(r[1] || ""),
      set: String(r[2] || ""),
      question: String(r[3] || ""),
      chosen: String(r[4] || ""),
      correctAnswer: String(r[5] || ""),
      result: String(r[6] || ""),
      score: String(r[7] || ""),
      percent: r[8] === "" ? null : r[8],
      missedCount: r[9],
      durationSec: r[10],
      sessionId: String(r[11] || ""),
      detail: detail,
      questionId: idMatch ? idMatch[1] : "",
      learner: learnerName(detail)
    });
  }

  var setNames = [
    "Hormones & Endocrine",
    "Diabetes Mellitus",
    "Childhood Cancer",
    "Neuro: ICP, Seizures, Meningitis",
    "Head Injury, Drowning & Mobility"
  ];

  var last = rows.length ? rows[rows.length - 1] : null;
  var answered = 0, correct = 0, finished = 0, reviews = 0;
  var sets = emptySets(setNames);
  var lastById = {};
  var learners = {};

  function L(name) {
    if (!learners[name]) {
      learners[name] = {
        name: name,
        questionsAnswered: 0,
        answeredCorrectly: 0,
        setsFinished: 0,
        reviewsFinished: 0,
        lastActivity: null,
        lastAction: null,
        sets: emptySets(setNames),
        lastById: {}
      };
    }
    return learners[name];
  }

  function bumpFinish(bucket, row) {
    if (!bucket[row.set]) return;
    bucket[row.set].completions++;
    var p = typeof row.percent === "number" ? row.percent : null;
    bucket[row.set].lastPercent = p;
    bucket[row.set].lastFinished = row.time;
    bucket[row.set].lastScore = row.score;
    if (p !== null && (bucket[row.set].bestPercent === null || p > bucket[row.set].bestPercent)) {
      bucket[row.set].bestPercent = p;
    }
  }

  for (var j = 0; j < rows.length; j++) {
    var row = rows[j];
    var person = L(row.learner);
    person.lastActivity = row.time;
    person.lastAction = row.event + (row.set ? " · " + row.set : "");
    if (row.event === "answered") {
      answered++;
      if (row.result === "Correct") correct++;
      if (sets[row.set]) {
        sets[row.set].answered++;
        if (row.result === "Correct") sets[row.set].correct++;
      }
      person.questionsAnswered++;
      if (row.result === "Correct") person.answeredCorrectly++;
      if (person.sets[row.set]) {
        person.sets[row.set].answered++;
        if (row.result === "Correct") person.sets[row.set].correct++;
      }
      if (row.questionId) {
        lastById[row.questionId] = row;
        person.lastById[row.questionId] = row;
      }
    }
    if (row.event === "finished_set") {
      finished++;
      person.setsFinished++;
      bumpFinish(sets, row);
      bumpFinish(person.sets, row);
    }
    if (row.event === "finished_review") {
      reviews++;
      person.reviewsFinished++;
    }
  }

  var byLearner = {};
  Object.keys(learners).forEach(function (name) {
    var person = learners[name];
    byLearner[name] = {
      name: name,
      lastActivity: person.lastActivity,
      lastAction: person.lastAction,
      questionsAnswered: person.questionsAnswered,
      answeredCorrectly: person.answeredCorrectly,
      accuracy: person.questionsAnswered ? person.answeredCorrectly / person.questionsAnswered : null,
      setsFinished: person.setsFinished,
      reviewsFinished: person.reviewsFinished,
      sets: summarizeSets(person.sets, setNames),
      missed: missedFrom(person.lastById)
    };
  });

  var recentWrong = [];
  for (var k = rows.length - 1; k >= 0 && recentWrong.length < 25; k--) {
    if (rows[k].event === "answered" && rows[k].result === "Wrong") recentWrong.push(rows[k]);
  }
  var recent = rows.slice(-20).reverse();

  return {
    lastActivity: last ? last.time : null,
    lastAction: last ? (last.event + (last.set ? " · " + last.set : "") + (last.learner ? " · " + last.learner : "")) : null,
    questionsAnswered: answered,
    answeredCorrectly: correct,
    accuracy: answered ? correct / answered : null,
    setsFinished: finished,
    reviewsFinished: reviews,
    sets: summarizeSets(sets, setNames),
    missed: missedFrom(lastById),
    byLearner: byLearner,
    recentWrong: recentWrong,
    recent: recent
  };
}
