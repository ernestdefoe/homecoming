<?php

namespace ErnestDefoe\Homecoming\Tests\integration\Fixtures;

/** Stands in for Page Builder's PageBuilderBlock extender: keeps the block class it was given. */
class StubPageBuilderBlock
{
    public function __construct(public string $block)
    {
    }
}
