<?php defined( 'ABSPATH' ) || exit;
$groups = [];
foreach ( $works as $id => $item ) {
    $focus = get_post_meta( $id, 'pg_directory_focus', true );
    if ( is_numeric( $focus ) && $focus >= 0 ) {
        $item['focus'] = (int) $focus;
    }
    $groups[ $item['collection_url'] ][] = $item;
}
?>
<div class="collection-bar"><h1>Collections</h1></div>
<div class="directory">
    <?php foreach ( $groups as $url => $items ) :
        $planes = array_unique( array_filter( array_column( $items, 'plane' ) ) );
        $total = count( $items );
        $drafts = count( array_column( $items, 'draft' ) );
        ?>
        <a class="series" href="<?php echo esc_url( $url ); ?>">
            <span class="samples">
                <?php foreach ( array_slice( $items, 0, 5 ) as $item ) :
                    $edition = $item['renditions'][ \PlanarGallery\featured_rendition_index( $item ) ];
                    $image = $edition['image'];
                    $sizes = $image['sizes'];
                    // A pre-sized attachment avoids asking the CDN to resize a large master.
                    if ( ! empty( $edition['panel'] ) ) {
                        $panel = \PlanarGallery\gallery_image( $edition['panel'] );
                        if ( $panel ) {
                            $sizes = [ $panel['width'] => $panel['original'] ];
                        }
                    }
                    $srcset = [];
                    foreach ( $sizes as $width => $src ) {
                        $srcset[] = $src . ' ' . $width . 'w';
                    }
                    ?>
                    <span class="sample">
                        <img src="<?php echo esc_url( $sizes[960] ?? end( $sizes ) ); ?>"
                            data-original="<?php echo esc_url( $image['original'] ); ?>"
                            srcset="<?php echo esc_attr( implode( ', ', $srcset ) ); ?>"
                            sizes="(max-width: 720px) 80vw, min(70vw, 110svh, 1285px)"
                            width="<?php echo (int) $image['width']; ?>" height="<?php echo (int) $image['height']; ?>"
                            style="--focus:<?php echo (int) $item['focus']; ?>%"
                            loading="<?php echo array_key_first( $groups ) === $url ? 'eager' : 'lazy'; ?>" alt="">
                    </span>
                <?php endforeach; ?>
            </span>
            <span class="legend">
                <span class="title"><?php echo esc_html( $items[0]['collection'] ); ?></span>
                <svg aria-hidden="true"><use href="#next"/></svg>
                <?php if ( $drafts ) : ?>
                    <span class="source"><span class="draft-label">Draft preview · <?php echo (int) $drafts; ?> unpublished</span></span>
                <?php endif; ?>
                <span class="source"><?php echo esc_html( implode( ' · ', array_filter( [ implode( ', ', $planes ), $total . ( 1 === $total ? ' AI-generated print' : ' AI-generated prints' ) ] ) ) ); ?></span>
            </span>
        </a>
    <?php endforeach; ?>
</div>
