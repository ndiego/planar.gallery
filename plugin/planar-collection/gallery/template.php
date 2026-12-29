<?php defined( 'ABSPATH' ) || exit;
$archive = $directory || $collection;
$view_class = $featured ? 'featured-view' : ( $archive ? 'archive-view' : 'single-view' );
?>
<div <?php echo get_block_wrapper_attributes( [ 'class' => 'planar ' . $view_class ] ); ?>
 data-works="<?php echo esc_attr( wp_json_encode( $archive ? [] : array_values( $works ) ) ); ?>"
 data-initial="<?php echo (int) $initial; ?>">
<?php include __DIR__ . '/symbols.php'; ?>
<span id="new-tab" hidden>Opens in a new tab</span>
<header>
    <a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>">Planar Gallery</a>
    <nav class="links">
        <a class="collection-link" href="<?php echo esc_url( home_url( '/collections/' ) ); ?>" <?php if ( $directory ) echo 'aria-current="page"'; ?>>Collections</a>
        <button data-open="about" aria-haspopup="dialog">About</button>
    </nav>
</header>
<dialog id="about" aria-labelledby="project" autofocus>
    <h2 id="project">Planar Gallery</h2>
    <p>Planar Gallery explores the planes of <em>Magic: The Gathering</em> through landscape studies. Each collection draws on existing card art to reimagine the terrain, light, and atmosphere of these worlds.</p>
    <p>All images are AI-generated and free to download and print. The model is listed below each title. Open Inspiration to see the original card art and illustrator credits.</p>
    <p class="byline">
        <span>Built and maintained by <a href="https://nickdiego.com/" target="_blank" rel="noopener" aria-describedby="new-tab">Nick Diego</a></span>
        <a href="https://x.com/nickmdiego" target="_blank" rel="noopener" aria-describedby="new-tab">@nickmdiego on X <svg aria-hidden="true"><use href="#external"/></svg></a>
    </p>
</dialog>
<main>
<?php if ( ! $has_drafts ) {
    \PlanarGallery\gallery_schema( $works, $work, $featured, $archive );
} ?>
<?php if ( $featured ) : ?>
    <?php include __DIR__ . '/featured.php'; ?>
<?php elseif ( $directory ) : ?>
    <?php include __DIR__ . '/directory.php'; ?>
<?php elseif ( $collection ) : ?>
    <?php include __DIR__ . '/collection.php'; ?>
<?php else : $first = $work['renditions'][0]; ?>
<div class="exhibit">
<div class="stage">
    <div class="art-frame">
        <button class="art" data-open="viewer" aria-haspopup="dialog" aria-label="Expand <?php echo esc_attr( $work['title'] . '. ' . $picture['alt'] ); ?>">
            <img id="scene" src="<?php echo esc_url( $picture['sizes'][1600] ?? end( $picture['sizes'] ) ); ?>"
              sizes="(max-width: 720px) 90vw, (max-width: 940px) 92vw, calc(min(91vw, 1720px) - clamp(286px, 22vw, 358px) - clamp(40px, 4.4vw, 92px))" srcset="<?php echo esc_attr( implode( ', ', $srcset ) ); ?>"
              alt="<?php echo esc_attr( $picture['alt'] ); ?>" width="<?php echo (int) $picture['width']; ?>" height="<?php echo (int) $picture['height']; ?>" fetchpriority="high">
            <span class="expand" aria-hidden="true"><svg><use href="#expand"/></svg></span>
        </button>
        <span class="art-status" role="status"></span>
    </div>
    <nav class="sequence" aria-label="Browse artworks">
        <button data-step="-1" aria-label="Previous artwork"><svg class="back"><use href="#next"/></svg><span>Previous</span></button>
        <button data-step="1" aria-label="Next artwork"><span>Next</span><svg><use href="#next"/></svg></button>
    </nav>
</div>
<div class="dock">
    <div class="label" aria-live="polite">
        <h1 class="title"><?php echo esc_html( $work['title'] ); ?></h1>
        <p id="scene-note"><?php echo esc_html( $work['description'] ); ?></p>
    </div>
    <dl class="print-details" aria-label="Print details">
        <div>
            <dt>Collection</dt>
            <dd><a class="collection-name" href="<?php echo esc_url( $work['collection_url'] ); ?>"><?php echo esc_html( $work['collection'] ); ?></a></dd>
        </div>
        <div <?php if ( ! $work['print_code'] ) echo 'hidden'; ?>>
            <dt>Print</dt>
            <dd id="print-code"><?php echo esc_html( $work['print_code'] ); ?></dd>
        </div>
        <div <?php if ( ! $work['plane'] ) echo 'hidden'; ?>>
            <dt>Plane</dt>
            <dd class="world"><?php echo esc_html( $work['plane'] ); ?></dd>
        </div>
        <div <?php if ( ! $work['card'] && ! $work['inspiration'] ) echo 'hidden'; ?>>
            <dt>Inspiration</dt>
            <dd><button id="notes" type="button" data-open="inspiration" aria-haspopup="dialog"><?php echo esc_html( $work['credit'] ?: 'View details' ); ?></button></dd>
        </div>
        <div>
            <dt>AI model</dt>
            <dd id="print-model" aria-live="polite"><?php echo esc_html( $first['model'] ?: 'Unspecified' ); ?></dd>
        </div>
        <?php if ( $has_drafts ) : ?>
            <div id="draft-status" <?php if ( empty( $work['draft'] ) ) echo 'hidden'; ?>>
                <dt>Status</dt>
                <dd><span class="draft-label">Draft preview</span></dd>
            </div>
        <?php endif; ?>
        <div <?php if ( ! empty( $work['draft'] ) ) echo 'hidden'; ?>>
            <dt>Published</dt>
            <dd><time id="print-published" datetime="<?php echo esc_attr( $work['published_iso'] ); ?>"><?php echo esc_html( $work['published'] ); ?></time></dd>
        </div>
    </dl>
    <div class="choices">
        <small>Renditions</small>
        <div class="renditions" role="group" aria-label="Renditions of this scene"></div>
    </div>
    <button class="download" data-open="guide" aria-haspopup="dialog"><svg aria-hidden="true"><use href="#download"/></svg>Download</button>
</div>
</div>
<noscript>
    <?php foreach ( $work['renditions'] as $rendition ) : ?>
        <p><a href="<?php echo esc_url( $rendition['image']['original'] ); ?>" download>Download <?php echo esc_html( $rendition['label'] . ' ' . $rendition['print_code'] ); ?></a></p>
    <?php endforeach; ?>
    <?php foreach ( $works as $item ) : ?>
        <a href="<?php echo esc_url( $item['url'] ); ?>"><?php echo esc_html( $item['title'] ); ?></a>
    <?php endforeach; ?>
</noscript>
<dialog id="inspiration" aria-labelledby="sourceHeading" autofocus>
    <div class="folio">
        <button class="mount" data-open="reference" aria-haspopup="dialog" aria-label="Enlarge original card" aria-describedby="scan">
            <img id="scan" <?php if ( $work['card'] ) : ?>src="<?php echo esc_url( $work['card']['original'] ); ?>"<?php endif; ?> width="488" height="680" loading="lazy" alt="<?php echo esc_attr( $work['credit'] ); ?>">
            <svg><use href="#expand"/></svg>
        </button>
        <div class="notes">
            <h2 id="sourceHeading">Inspiration</h2>
            <h3 id="credit"><?php echo esc_html( $work['credit'] ); ?></h3>
            <p id="essay"><?php echo esc_html( $work['inspiration'] ); ?></p>
            <dl class="print-details">
                <div><dt>Printing</dt><dd id="printing"><?php echo esc_html( $work['series'] . ' #' . $work['number'] . ' (' . $work['year'] . ')' ); ?></dd></div>
                <div><dt>Plane</dt><dd id="plane"><?php echo esc_html( $work['plane'] ); ?></dd></div>
                <div><dt>Card type</dt><dd id="type"><?php echo esc_html( $work['type'] ); ?></dd></div>
            </dl>
            <a class="out" id="spell" href="<?php echo esc_url( $work['link'] ); ?>" target="_blank" rel="noopener" aria-describedby="new-tab">View on Spellbinder <svg><use href="#external"/></svg></a>
        </div>
    </div>
</dialog>
<dialog id="reference" aria-label="Original card" autofocus><img id="largeCard" alt=""></dialog>
<dialog id="guide" aria-labelledby="printTitle" autofocus>
    <small>Download &amp; print</small>
    <h2 id="printTitle"></h2>
    <p id="version"></p>
    <div class="wall"><img id="paper" alt=""></div>
    <a class="download" href="<?php echo esc_url( $picture['original'] ); ?>" download><svg aria-hidden="true"><use href="#download"/></svg>Download 5K PNG</a>
    <details class="print-guide">
        <summary>Print size guide<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg></summary>
        <table aria-label="Print sizes at full resolution">
            <thead><tr><th scope="col">Inches</th><th scope="col">Centimeters</th><th scope="col">PPI</th></tr></thead>
            <tbody></tbody>
        </table>
        <p>The same PNG works for all four sizes. Smaller prints have more pixels per inch (PPI). Choose “fit” at your print lab to keep the full image.</p>
    </details>
</dialog>
<?php endif; ?>
<?php if ( ! $featured && ! $directory ) : ?>
<dialog id="viewer" aria-label="Expanded artwork" aria-describedby="current" autofocus>
    <div id="canvas" tabindex="0" role="group" aria-label="Artwork" aria-describedby="viewer-help">
        <img id="large" alt="" draggable="false">
    </div>
    <span id="viewer-help" hidden>Drag to pan. Pinch or use plus and minus to zoom. Double tap or press Enter to toggle zoom. Tap to hide or show controls. Use arrow keys to pan here, or Escape to close.</span>
    <span id="current" class="screen-reader-text" role="status"></span>
    <div class="viewer-zoom" role="group" aria-label="Zoom">
        <button type="button" aria-label="Zoom out" data-zoom="out"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16"/></svg></button>
        <button type="button" aria-label="Fit full artwork" data-zoom="fit"><svg aria-hidden="true"><use href="#expand"/></svg></button>
        <button type="button" aria-label="Zoom in" data-zoom="in"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16M12 4v16"/></svg></button>
    </div>
    <div class="viewbar">
        <button data-step="-1" aria-label="Previous artwork"><svg class="back" aria-hidden="true"><use href="#next"/></svg></button>
        <input type="range" class="viewer-pan" min="0" max="1000" step="1" aria-label="Pan across artwork" hidden>
        <button data-step="1" aria-label="Next artwork"><svg aria-hidden="true"><use href="#next"/></svg></button>
    </div>
</dialog>
<?php endif; ?>
</main>
<footer class="notice">
    <p>Planar Gallery is unofficial fan content under the <a href="https://company.wizards.com/en/legal/fancontentpolicy">Fan Content Policy</a>. Wizards of the Coast has not approved or endorsed it.</p>
    <p>Portions of the materials belong to Wizards of the Coast. © Wizards of the Coast LLC.</p>
</footer>
</div>
