var embeddedRegexp = /^data:/i;

// The text is scanned in a single pass by one regexp which works as a tokenizer: at every position it matches either
// a token with url (url(...), @import ...) or a token which has to be skipped as a whole (comment, string, identifier).
// Every character class in a repetition excludes the characters which can follow it, so the regexp cannot backtrack
// catastrophically (ReDoS)

// As in CSS spec, unterminated comment ends at the end of input
var comment = /\/\*[\s\S]*?(?:\*\/|$)/.source;
// Terminated comment without lazy quantifier, safe to use inside repetition
var closedComment = /\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\//.source;
var whitespace = '(?:\\s|' + closedComment + ')';

var doubleQuoted = /"((?:\\[\s\S]|[^"\\\n])*)"/.source;
var singleQuoted = /'((?:\\[\s\S]|[^'\\\n])*)'/.source;
var unquotedChar = /(?:\\[\s\S]|[^"'()\\\s])/.source;
var unquoted = '(' + unquotedChar + '+(?:\\s+' + unquotedChar + '+)*)';

var closedString = /"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'/.source;
// As in CSS spec, unterminated string ends at newline or end of input
var skippedString = /"(?:\\[\s\S]|[^"\\\n])*\\?(?:"|\n|$)|'(?:\\[\s\S]|[^'\\\n])*\\?(?:'|\n|$)/.source;
// Identifier with escapes, so url is found only at the start of a name (not in my-url(...)) and escaped quotes
// do not start a string
var skippedIdentifier = /(?:[\w-]|[\u0080-\uFFFF]|\\[\s\S])+/.source;

var urlsRegexp = new RegExp([
	comment,
	// url("path"), url('path'), url(path)
	'url\\s*\\(\\s*(?:(?:' + doubleQuoted + '|' + singleQuoted + '|' + unquoted + ')\\s*)?\\)',
	// Invalid url(...), e.g. unquoted with quotes inside: skipped till the closing parenthesis as in CSS spec.
	// Parentheses inside closed strings do not end it
	'url\\s*\\((?:' + closedString + '|\\\\[\\s\\S]|[^)\\\\])*\\)?',
	// @import "path", @import 'path'
	'@import' + whitespace + '*(?:' + doubleQuoted + '|' + singleQuoted + ')',
	// @import path; @ is excluded so the path cannot run over following @import rules and be rescanned from each of them
	'@import' + whitespace + '+(?!url\\s*\\(|\\/\\*)([^\\s;@"\'()]+)(?=[\\s;]|$)',
	skippedString,
	skippedIdentifier
].join('|'), 'ig');

function isEmbedded (src) {
	return embeddedRegexp.test(src.trim());
}

function getUrls (text) {
	var urls = [];
	var found = Object.create(null);
	var urlMatch, url;

	urlsRegexp.lastIndex = 0;
	while ((urlMatch = urlsRegexp.exec(text))) {
		// Groups 1-3 for url(...), 4-5 for @import "...", 6 for @import path
		url = urlMatch[1] || urlMatch[2] || urlMatch[3] || urlMatch[4] || urlMatch[5] || urlMatch[6];

		if (url && !isEmbedded(url) && !found[url]) {
			found[url] = true;
			urls.push(url);
		}
	}

	return urls;
}

module.exports = getUrls;
