<?php defined( 'ABSPATH' ) || exit;
$groups = [];
foreach ( $works as $item ) {
    $groups[ $item['collection_url'] ][] = $item;
}
?>
<div class="collection-bar"><h1>Collections</h1></div>
<div class="directory">
    <?php foreach ( $groups as $url => $items ) :
        $planes = array_unique( array_filter( array_column( $items, 'plane' ) ) );
        $total = count( $items );
        ?>
        <a class="series" href="<?php echo esc_url( $url ); ?>">
            <span class="samples">
                <?php foreach ( array_slice( $items, 0, 5 ) as $item ) :
                    $sizes = $item['renditions'][0]['image']['sizes'];
                    ?>
                    <img src="<?php echo esc_url( $sizes[960] ?? end( $sizes ) ); ?>" width="960" height="540" alt="">
                <?php endforeach; ?>
            </span>
            <span class="legend">
                <span class="title"><?php echo esc_html( $items[0]['collection'] ); ?></span>
                <svg aria-hidden="true"><use href="#next"/></svg>
                <span class="source"><?php echo esc_html( implode( ' · ', array_filter( [ implode( ', ', $planes ), $total . ( 1 === $total ? ' AI-generated print' : ' AI-generated prints' ) ] ) ) ); ?></span>
            </span>
        </a>
    <?php endforeach; ?>
</div>
