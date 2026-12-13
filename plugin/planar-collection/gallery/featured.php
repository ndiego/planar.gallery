<?php defined( 'ABSPATH' ) || exit; ?>
<figure class="featured">
    <div class="pan-window<?php if ( $picture['width'] <= $picture['height'] ) echo ' matted'; ?>">
        <a class="featured-art" href="<?php echo esc_url( $work['url'] ); ?>" aria-labelledby="featured-title" aria-describedby="scene">
            <img id="scene" src="<?php echo esc_url( $picture['sizes'][1600] ?? end( $picture['sizes'] ) ); ?>"
                sizes="(max-width: 720px) and (orientation: portrait) clamp(107vw, calc((100svh - 226px) * 1.778), 324vw), (max-width: 720px) 90vw, min(91vw, 1720px)" srcset="<?php echo esc_attr( implode( ', ', $srcset ) ); ?>"
                alt="<?php echo esc_attr( $picture['alt'] ); ?>" width="<?php echo $picture['width']; ?>" height="<?php echo $picture['height']; ?>" fetchpriority="high">
        </a>
    </div>
    <input class="pan-control" type="range" min="0" max="100" step="1" aria-label="Pan across artwork">
    <span class="screen-reader-text" role="status" id="slide-error"></span>
    <figcaption>
        <div aria-live="polite" aria-atomic="true">
            <h1 id="featured-title"><a href="<?php echo esc_url( $work['url'] ); ?>"><?php echo esc_html( $work['title'] ); ?></a></h1>
            <p><a class="collection-name" href="<?php echo esc_url( $work['collection_url'] ); ?>"><?php echo esc_html( $work['collection'] ); ?></a> <span aria-hidden="true">·</span> AI-generated</p>
        </div>
        <?php if ( count( $works ) > 1 ) : ?>
        <nav aria-label="Featured artworks" hidden>
            <button data-step="-1" aria-label="Previous artwork"><svg class="back" aria-hidden="true"><use href="#next"/></svg></button>
            <span id="position"><?php echo esc_html( sprintf( '01 / %02d', count( $works ) ) ); ?></span>
            <button data-step="1" aria-label="Next artwork"><svg aria-hidden="true"><use href="#next"/></svg></button>
        </nav>
        <?php endif; ?>
    </figcaption>
</figure>
