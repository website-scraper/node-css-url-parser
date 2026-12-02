var embeddedRegexp = /^data:/i;

// Matches either a string (kept as is) or a comment (removed), so comment-like sequences inside strings are preserved.
// As in CSS spec, unterminated string ends at newline or end of input and unterminated comment ends at end of input.
// Every match attempt starting with a quote or /* always succeeds, so the regexp never rescans text (no ReDoS)
var commentRegexp = /("(?:\\[\s\S]|[^"\\\n])*\\?(?:"|\n|$)|'(?:\\[\s\S]|[^'\\\n])*\\?(?:'|\n|$))|\/\*[\s\S]*?(?:\*\/|$)/g;

// Character classes below are mutually exclusive so the regexp cannot backtrack catastrophically (ReDoS)
var doubleQuoted = '"((?:\\\\[\\s\\S]|[^"\\\\\\n])*)"';
var singleQuoted = '\'((?:\\\\[\\s\\S]|[^\'\\\\\\n])*)\'';
var unquotedChar = '(?:\\\\[\\s\\S]|[^"\'()\\\\\\s])';
var unquoted = '(' + unquotedChar + '+(?:\\s+' + unquotedChar + '+)*)';

var urlsRegexp = new RegExp([
	// url("path"), url('path'), url(path); lookbehind skips functions which only end with "url", e.g. my-url(...)
	'(?<![\\w-])url\\s*\\(\\s*(?:(?:' + doubleQuoted + '|' + singleQuoted + '|' + unquoted + ')\\s*)?\\)',
	// @import "path", @import 'path'
	'@import\\s*(?:' + doubleQuoted + '|' + singleQuoted + ')',
	// @import path
	'@import\\s+([^\\s;"\'()]+)(?=[\\s;]|$)'
].join('|'), 'ig');

function isEmbedded (src) {
	return embeddedRegexp.test(src.trim());
}

function keepStrings (match, str) {
	return str || '';
}

function getUrls (text) {
	var urls = [];
	var urlMatch, url;

	text = text.replace(commentRegexp, keepStrings);

	urlsRegexp.lastIndex = 0;
	while ((urlMatch = urlsRegexp.exec(text))) {
		// Groups 1-3 for url(...), 4-5 for @import "...", 6 for @import path
		url = urlMatch[1] || urlMatch[2] || urlMatch[3] || urlMatch[4] || urlMatch[5] || urlMatch[6];

		if (url && !isEmbedded(url) && urls.indexOf(url) === -1) {
			urls.push(url);
		}
	}

	return urls;
}

module.exports = getUrls;
