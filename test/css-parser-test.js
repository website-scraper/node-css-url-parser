var parseCssUrls = require('../index');
require('should');

describe('Parse css urls', function () {
	it('should return array of entries from url(...), @import url(...) and @import ...', function () {
		var text = '\
			@import url("a.css");                  \
			@import url(\'b.css\') tv;             \
			@import url(c.css);                    \
			@import "d.css" screen;                \
			@import \'e.css\';                     \
			@import f.css;                         \
			.image {                               \
				background-image: url ("g.css");   \
				background-image: url (\'h.css\'); \
				background-image: url (i.css);	   \
			}                                      \
		';

		var urls = parseCssUrls(text);
		urls.should.be.instanceof(Array).and.have.lengthOf(9);
		urls.should.containEql('a.css');
		urls.should.containEql('b.css');
		urls.should.containEql('c.css');
		urls.should.containEql('d.css');
		urls.should.containEql('e.css');
		urls.should.containEql('f.css');
		urls.should.containEql('g.css');
		urls.should.containEql('h.css');
		urls.should.containEql('i.css');
	});

	it('should exclude duplicated urls', function () {
		var text = '\
			@import url("a.css");                \
			@import a.css;                       \
			.image { background: url("a.css"); } \
		';

		var urls = parseCssUrls(text);
		urls.should.be.instanceof(Array).and.have.lengthOf(1);
		urls.should.containEql('a.css');
	});

	it('should ignore empty urls', function () {
		var text = 'div.image { background-image: url(""); } ';

		var urls = parseCssUrls(text);
		urls.should.be.instanceof(Array);
		urls.should.have.length(0);
	});

	it('should return empty array if no urls were found', function () {
		var text = 'no css urls should be found in this text';

		var urls = parseCssUrls(text);
		urls.should.be.instanceof(Array);
		urls.should.have.length(0);
	});

	it('should handle urls with spaces inside brackets', function () {
		var text1 = '.image { background: url( "1.css"); } ';
		var urls1 = parseCssUrls(text1);
		urls1.should.be.instanceof(Array).and.have.lengthOf(1);
		urls1.should.containEql('1.css');

		var text2 = '.image { background: url(		"2.css"); } ';
		var urls2 = parseCssUrls(text2);
		urls2.should.be.instanceof(Array).and.have.lengthOf(1);
		urls2.should.containEql('2.css');

		var text3 = '.image { background: url(\'3.css\'    ); } ';
		var urls3 = parseCssUrls(text3);
		urls3.should.be.instanceof(Array).and.have.lengthOf(1);
		urls3.should.containEql('3.css');
	});

	it('should handle urls with spaces inside quotes', function () {
		var text = '.image { background: url(" a.css"); } ';
		var urls = parseCssUrls(text);
		urls.should.be.instanceof(Array).and.have.lengthOf(1);
		urls.should.containEql(' a.css');
	});

	it('should handle urls without extension', function () {
		var text = '.image { background: url("image-without-ext"); } ';
		var urls = parseCssUrls(text);
		urls.should.be.instanceof(Array).and.have.lengthOf(1);
		urls.should.containEql('image-without-ext');
	});

	describe('quotes', function () {
		it('should find url without quotes', function () {
			var text = '.image { background: url(bg.jpg); } ';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array).and.have.lengthOf(1);
			urls.should.containEql('bg.jpg');
		});

		it('should find url containing single quotes inside double quotes', function () {
			var text = '.image { background: url("bg\'1.jpg"); }';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array).and.have.lengthOf(1);
			urls.should.containEql('bg\'1.jpg');
		});

		it('should find url containing double quotes inside single quotes', function () {
			var text = '.image { background: url(\'bg" 23\'); }';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array).and.have.lengthOf(1);
			urls.should.containEql('bg" 23');
		});

		it('should find import without quotes', function () {
			var text = '@import new.css;';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array).and.have.lengthOf(1);
			urls.should.containEql('new.css');
		});

		it('should find import containing single quotes inside double quotes', function () {
			var text = '@import "new\'11\'.css";';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array).and.have.lengthOf(1);
			urls.should.containEql('new\'11\'.css');
		});

		it('should find import containing double quotes inside single quotes', function () {
			var text = '@import \'new" _2_".css\';';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array).and.have.lengthOf(1);
			urls.should.containEql('new" _2_".css');
		});
	});

	describe('parentheses', function () {
		it('should handle parentheses inside url in filename', function () {
			var text = '.image { background: url("test (2).png"); } ';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array).and.have.lengthOf(1);
			urls.should.containEql('test (2).png');
		});

		it('should handle parentheses inside url in extension', function () {
			var text = '.image { background: url(\'test.png (2)\'); } ';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array).and.have.lengthOf(1);
			urls.should.containEql('test.png (2)');
		});

		it('should handle parentheses inside @import', function () {
			var text = '@import "import)).css" ';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array).and.have.lengthOf(1);
			urls.should.containEql('import)).css');
		});
	});

	describe('comments', function () {
		it('should ignore comments and return empty array if there are only comments in text', function () {
			var text = '\
				/* @import url("a.css");                         \
				 @import url("b.css");                           \
				 .image { background-image: url("bg.png"); } */  \
				 \
			';

			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array);
			urls.should.have.length(0);
		});

		it('should ignore comments and return only urls from rules', function () {
			var text = '\
				/* @import url("a.css"); */            \
				@import url("b.css");                  \
			';

			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array);
			urls.should.have.length(1);
			urls.should.containEql('b.css');
		});

		it('should ignore comments because they may be tricky', function () {
			var text = '\
				/* @import hahahaha  */\
				@import url("a.css");  \
			';

			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array);
			urls.should.have.length(1);
			urls.should.containEql('a.css');
		});
	});

	describe('Data URI', function () {
		it('should ignore base64 encoded images', function () {
			var text = '\
				div.image { \
					background-image: url(\'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAZdEVYdFNvZnR3YXJlAEFkb2JlIEltYWdlUmVhZHlxyWU8AAACXklEQVQ4T82TX0hTYRjGZ8Oryp2j5f5l/iHKdVOjZabzSm1MnNuB0sSI1BiNLqoLt93UVTejSJ1L19of0Qs1aNG6CELmhcacZRmZkIUWhUZBF92EFc/pe7/IdEbXffDy8j7P7zy8nPMdheK/Obn7Tur1Vl9/kaMnWSIFkrubQklDczS5tyXGO82kk6+z+gYFY1vhuuXzzJ7hgqYhuahxQN7VMiwbWuOyoT0hF564yzvNpJNPXF6VN742QJlb5X2kl8LYKQVR0hhFyfEBHHLFcTE6zTvNpJNPHPEsQPk7JFusdE+uDdhmC+NSdAp0qNO8NoB49nD2nwCzJ6WTbqLA0Yfio2FopQjGnrzHnfFFPHy+DK0jguJjYe4TJzI+I6AjpbOHsMPeC40tiCMX4ph78xnG9hG8/fAFNedvQ9MQ5D5xorkjI6CiI6VlgL4hgC013egamcbQ6EsoyjuRmFhAJ5tJJ584kfHrN2CC2tYHbb0fuRY/nr3+iHNdY1DbbsAbnMDswieIlm7uaxi3MYCtpK7vhar6Ciqdg/i68h3pF0uYnF3C1NwyVr79QIVzgPlXQdxfA/Lrr0N5+DIi92bwIL2I7VY/SpvDyK/rwfjMO0QST7lP3MZ3YHY/zmfJQrUPDvcIytpiEGqvQV3n5738dD/Tb3H/V4CH7sHqZ8xSmVz3NVJM1th65c3VXbJgCcg6R0jW2kO8qyw9XCdfI/XLQtnZURawafU2KnMKanP2n0qpDrpeqQ4453mZnPOC6Qzvqxrztxpb00qx0Jr5I2cxQcuqlNWef5SBeTpWxCt+AlBhYa97xG2bAAAAAElFTkSuQmCC\'); \
				}           \
			';

			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array);
			urls.should.have.length(0);
		});

		it('should ignore base64 encoded fonts', function () {
			var text = '       \
				@font-face {    \
				font-family: \'icons\';  \
				src: url(data:application/vnd.ms-fontobject;charset=utf-8;base64,[BASE_64_STRING]); \
				src: url(data:application/vnd.ms-fontobject;charset=utf-8;base64,[BASE_64_STRING]) format(\'eot\'), \
					url(data:application/font-woff;charset=utf-8;base64,[BASE_64_STRING]) format(\'woff\'),   \
					url(data:application/x-font-ttf;charset=utf-8;base64,[BASE_64_STRING]) format(\'truetype\'), \
					url(data:image/svg+xml;charset=utf-8;base64,[BASE_64_STRING]) format(\'svg\'); \
				} \
			';

			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array);
			urls.should.have.length(0);
		});

		it('should ignore utf-8 encoded data uri', function () {
			var text = 'img.grayscale { \
				filter: url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\'></svg>"); \
			}';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array);
			urls.should.have.length(0);
		});

		it('should ignore minimal data uri ("data:,")', function () {
			var text = 'img.grayscale { \
				filter: url("data:,"); \
			}';
			var urls = parseCssUrls(text);
			urls.should.be.instanceof(Array);
			urls.should.have.length(0);
		});
	});

	describe('@import edge cases', function () {
		it('should find quoted import at the end of input', function () {
			parseCssUrls('@import "a.css"').should.eql(['a.css']);
			parseCssUrls('@import \'b.css\'').should.eql(['b.css']);
		});

		it('should find unquoted import at the end of input', function () {
			parseCssUrls('@import a.css').should.eql(['a.css']);
		});

		it('should find quoted import without whitespace after @import', function () {
			parseCssUrls('@import"a.css";').should.eql(['a.css']);
		});

		it('should not include trailing characters after quoted import', function () {
			parseCssUrls('@import "a.css"screen;').should.eql(['a.css']);
		});

		it('should find import with whitespace between url and parenthesis', function () {
			parseCssUrls('@import url ("a.css");').should.eql(['a.css']);
			parseCssUrls('@import URL (b.css);').should.eql(['b.css']);
		});

		it('should find import separated by comments', function () {
			parseCssUrls('@import/**/url(a.css);').should.eql(['a.css']);
			parseCssUrls('@import /* c */ "b.css";').should.eql(['b.css']);
			parseCssUrls('@import /* c *//**/ c.css;').should.eql(['c.css']);
		});

		it('should not treat unterminated comment as import', function () {
			parseCssUrls('@import /* a.css;').should.eql([]);
		});
	});

	describe('url() edge cases', function () {
		it('should ignore functions whose name only ends with url', function () {
			parseCssUrls('.x { mask: my-url(a.png); b: myurl(b.png); }').should.eql([]);
		});

		it('should keep escaped parentheses in unquoted url', function () {
			parseCssUrls('.x { background: url(a\\).png); }').should.eql(['a\\).png']);
		});

		it('should keep escaped quotes in quoted url', function () {
			parseCssUrls('.x { background: url("a\\"b.png"); }').should.eql(['a\\"b.png']);
		});

		it('should not return url with unclosed quote', function () {
			parseCssUrls('.a { background: url("a.png); } .b { background: url(b.png); }').should.eql(['b.png']);
		});

		it('should find url right after comment', function () {
			parseCssUrls('.a{background:#fff/**/url(a.png)}').should.eql(['a.png']);
		});

		it('should not treat /* inside unquoted url as comment', function () {
			parseCssUrls('.a{background:url(//cdn.com/img/*.png)} .b{background:url(b.png)}')
				.should.eql(['//cdn.com/img/*.png', 'b.png']);
			parseCssUrls('.a{background:url(x/*y*/z.png)}').should.eql(['x/*y*/z.png']);
		});

		it('should skip unquoted url with quotes inside as a whole', function () {
			var text = '.a{background:url(data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\'>' +
				'<path fill=\'url(#g)\'/></svg>)} .b{background:url(b.png)}';
			parseCssUrls(text).should.eql(['b.png']);
			parseCssUrls('.a{background:url(it\'s.png)} /* url(x.png) */').should.eql([]);
		});

		it('should ignore url inside strings and attribute selectors', function () {
			parseCssUrls('.a{content:"see url(foo.png)"}').should.eql([]);
			parseCssUrls('.sel[data-x=\'url(q.png)\']{color:red}').should.eql([]);
			parseCssUrls('.a{content:"@import \\"a.css\\""}').should.eql([]);
		});

		it('should find multiple urls on one line', function () {
			parseCssUrls('.x { background: url(a.png), url("b.png"); }').should.eql(['a.png', 'b.png']);
		});
	});

	describe('comment-like sequences in strings', function () {
		it('should not treat /* */ inside url string as comment', function () {
			parseCssUrls('.x { background: url("x/*y*/z.png"); }').should.eql(['x/*y*/z.png']);
		});

		it('should not start comment from /* inside string', function () {
			var text = '.a { content: "/*"; } .b { background: url(keep.png); } /* c */';
			parseCssUrls(text).should.eql(['keep.png']);
		});

		it('should treat unterminated comment as comment till the end of input', function () {
			parseCssUrls('.a { background: url(a.png); } /* .b { background: url(b.png); }').should.eql(['a.png']);
		});

		it('should not start string from escaped quote outside of string', function () {
			var text = '.a\\\'b{color:red}/* url(x.png) */ .c{background:url(c.png)}';
			parseCssUrls(text).should.eql(['c.png']);
			parseCssUrls('.content-\\[\\\'\\\'\\]{}/* url(x.png) */.d{background:url(d.png)}').should.eql(['d.png']);
		});

		it('should end unterminated string at newline', function () {
			parseCssUrls('.a { content: "/*\n} .b { background: url(b.png); } /* c */').should.eql(['b.png']);
		});
	});

	it('should ignore data uri regardless of case', function () {
		parseCssUrls('.x { background: url(DATA:image/png;base64,AAA); }').should.eql([]);
	});

	describe('comments inside url()', function () {
		it('should skip comments around quoted url', function () {
			parseCssUrls('.a{background:url("a.png" /* c */)}').should.be.eql(['a.png']);
			parseCssUrls('.a{background:url(/* c */ \'a.png\')}').should.be.eql(['a.png']);
			parseCssUrls('.a{background:url(/* c *//* d */"a.png"/* e */ /* f */)}').should.be.eql(['a.png']);
		});

		it('should skip comments separated by whitespace from unquoted url', function () {
			parseCssUrls('.a{background:url( /* c */ a.png)}').should.be.eql(['a.png']);
			parseCssUrls('.a{background:url(/* c */a.png /* d */)}').should.be.eql(['a.png']);
			parseCssUrls('.a{background:url(a.png\n/* d */\n)}').should.be.eql(['a.png']);
		});

		it('should keep /* inside unquoted url', function () {
			parseCssUrls('.a{background:url(http://example.com/*/a.png)}').should.be.eql(['http://example.com/*/a.png']);
		});

		it('should skip comments with closing parenthesis', function () {
			parseCssUrls('.a{background:url("a.png" /* ) */)}').should.be.eql(['a.png']);
			parseCssUrls('.a{background:url(/* (c) */ "a.png")}').should.be.eql(['a.png']);
		});

		it('should not find url in url() with comment only', function () {
			parseCssUrls('.a{background:url(/* a.png */)} .b{background:url(b.png)}').should.be.eql(['b.png']);
		});
	});

	describe('newlines', function () {
		it('should handle escaped CRLF as line continuation in string', function () {
			parseCssUrls('.a{content:"x\\\r\ny";background:url(a.png)}\r\n.b{background:url(b.png)}')
				.should.be.eql(['a.png', 'b.png']);
			parseCssUrls('.a{content:"foo\\\r\nbar url(x.png)"} .b{background:url(b.png)}').should.be.eql(['b.png']);
			parseCssUrls('.a{content:\'foo\\\r\nbar url(x.png)\'} .b{background:url(b.png)}').should.be.eql(['b.png']);
		});

		it('should end unterminated string at \\r and \\f', function () {
			parseCssUrls('.a{content:"unterminated\r.b{background:url(b.png)}').should.be.eql(['b.png']);
			parseCssUrls('.a{content:\'unterminated\f.b{background:url(b.png)}').should.be.eql(['b.png']);
			parseCssUrls('.a{content:"unterminated\r\n.b{background:url(b.png)}').should.be.eql(['b.png']);
		});

		it('should not find quoted url with unescaped newline', function () {
			parseCssUrls('.a{background:url("a\r.png")} .b{background:url(b.png)}').should.be.eql(['b.png']);
		});
	});

	describe('at-rules with url() which is not a resource', function () {
		it('should not find url in @namespace', function () {
			parseCssUrls('@namespace url(http://www.w3.org/1999/xhtml);').should.be.eql([]);
			parseCssUrls('@NAMESPACE svg url("http://www.w3.org/2000/svg"); .a{background:url(a.png)}').should.be.eql(['a.png']);
			parseCssUrls('@namespace "http://www.w3.org/1999/xhtml;url(x.png)"; .a{background:url(a.png)}').should.be.eql(['a.png']);
		});

		it('should not find url in @document prelude, but find urls in its rules', function () {
			parseCssUrls('@document url(http://example.com/), url-prefix("http://example.com/a") { .a{background:url(a.png)} }')
				.should.be.eql(['a.png']);
			parseCssUrls('@-moz-document url(http://example.com/) { .a{background:url(a.png)} }').should.be.eql(['a.png']);
		});

		it('should find urls in at-rules with similar names', function () {
			parseCssUrls('@namespaces url(a.png);').should.be.eql(['a.png']);
		});
	});

	describe('input type', function () {
		it('should throw TypeError if text is not a string', function () {
			[undefined, null, 42, {}, Buffer.from('url(a.png)')].forEach(function (text) {
				(function () { parseCssUrls(text); }).should.throw(TypeError);
			});
		});
	});

	describe('performance', function () {
		// Inputs which made some version of the regexp polynomial, built from n repetitions
		function buildInputs (n) {
			return [
				'url(' + ' '.repeat(n),
				'url('.repeat(n),
				'url("' + 'a'.repeat(n),
				'url(' + 'a '.repeat(n),
				'@import ' + ' '.repeat(n),
				'/*' + ' '.repeat(n),
				'"' + '\\"'.repeat(n),
				'/*' + 'a/*'.repeat(n),
				'"\\'.repeat(n),
				'url("'.repeat(n),
				'@import "'.repeat(n),
				'@import' + '/**/'.repeat(n),
				'@import/*' + '*a'.repeat(n),
				'@import ' + '/* */ '.repeat(n) + '(',
				'url' + ' '.repeat(n),
				'url(a' + ' a'.repeat(n) + '"',
				'-'.repeat(n) + '\\',
				'\''.repeat(n),
				'url(' + '"\''.repeat(n),
				'url(")'.repeat(n) + 'url(\')'.repeat(n),
				'@import/**/@import*'.repeat(n) + ')',
				'\\"' + '/**/@import'.repeat(n) + '@import)',
				'*/' + '@import/*/**/url\u00e9'.repeat(n) + 'url(',
				'url(' + '/**/'.repeat(n) + '"',
				'url(' + '/**/ '.repeat(n) + '"',
				'url(a ' + '/**/ '.repeat(n) + '"',
				'url("a"' + '/**/'.repeat(n) + '"',
				'url(/*)'.repeat(n),
				'url(a /*)'.repeat(n),
				'url("a"/*)'.repeat(n),
				'url( /*\\)'.repeat(n),
				'url(a .' + '/**/'.repeat(n) + '"',
				'url( ' + '\\"/*'.repeat(n) + '\r\n',
				'url(a \\\r' + '/*url@import'.repeat(n) + '\\\r\nurl(a ',
				'url( ' + 'x.css/*\\\r\n'.repeat(n) + '\'',
				'url(' + 'a\\\r\n'.repeat(n) + '"',
				'url("' + '\\\r\n'.repeat(n),
				'"' + '\\\r'.repeat(n) + '\n',
				'url(/* ) */'.repeat(n),
				'url("a"/*)'.repeat(n) + '*',
				'@namespace"'.repeat(n),
				'@document ' + '\\"'.repeat(n),
				'@document \'\\"a'.repeat(n) + '\'',
				'\\"@namespace\\\r\n@'.repeat(n) + '/',
				'@namespace\';@document"{'.repeat(n),
				'@namespace ' + '"a" '.repeat(n) + '\'',
				Array.from({length: n}, function (_, i) { return 'url(' + i + '.png)'; }).join(' ')
			];
		}

		// Best of several runs, in milliseconds
		function measure (input) {
			var best = Infinity;
			var i, start;
			for (i = 0; i < 3; i++) {
				start = process.hrtime.bigint();
				parseCssUrls(input);
				best = Math.min(best, Number(process.hrtime.bigint() - start) / 1e6);
			}
			return best;
		}

		it('should not backtrack catastrophically on malicious input', function () {
			// Time is compared between two sizes instead of a fixed limit, so the result does not depend on the speed
			// of the machine: for 4 times bigger input linear scan takes 4 times longer, quadratic one - 16 times
			this.timeout(60000);
			// Sizes are small enough for a quadratic scan to finish and fail the assertion instead of hanging
			var small = buildInputs(5000);
			var big = buildInputs(20000);

			small.forEach(function (input, i) {
				var smallTime = measure(input);
				var bigTime = measure(big[i]);
				bigTime.should.be.below(smallTime * 8 + 10, 'input #' + i + ' ' + JSON.stringify(input.slice(0, 40)));
			});
		});

		it('should not overflow regexp stack on very long tokens', function () {
			var long = 'A'.repeat(10000000);
			var rest = ' .b{background:url(b.png)}';
			var inputs = [
				'.a{src:url(data:font/woff2;base64,' + long + ')}',
				'.a{src:url("data:font/woff2;base64,' + long + '")}',
				'.a{src:url(\'data:font/woff2;base64,' + long + '\')}',
				'.a{content:"' + long + '"}',
				'.a{content:"' + long + '\n',
				long,
				'@import' + ' '.repeat(10000000) + '"b.png";',
				'@import' + ' '.repeat(10000000) + 'b.png;',
				'.a{src:url(a"' + long + ')}'
			];
			inputs.forEach(function (input) {
				parseCssUrls(input + rest).should.be.eql(['b.png']);
			});
		});
	});
});
